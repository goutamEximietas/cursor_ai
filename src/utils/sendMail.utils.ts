import {
  SendEmailCommand,
  SendRawEmailCommand,
  SESClient,
} from '@aws-sdk/client-ses';
import { IRequisition } from 'database/models/Requisition.models';
import { UserAttributes } from 'database/models/User.models';
import { envConfiguration } from '../configs/env.config';
import logger from '../logger';
import mailLogger from '../mailLogger';
import { getS3DocumentURL } from './aws.utils';
import { OFFER_APPROVED_SUBJECT } from './constants.utils';
import { getEmailBodyAndSubject } from './functions.utils';

import {
  getTemplateForHiringManager,
  getTemplateForHRHeadAndFinance,
} from './mailTemplates';
import { globalDetails } from './globalDetails.utils';

require('dotenv').config();

const SES_CONFIG: {
  credentials: any;
  region: string;
} = {
  credentials: {
    accessKeyId: process.env.ACCESSKEYID,
    secretAccessKey: process.env.SECRETKEYID,
  },
  region: process.env.AWS_REGION || 'us-east-1',
};

const AWS_SES = new SESClient(SES_CONFIG);
export const sendEmail = async (
  recipientEmail: string,
  subject: string,
  body: string,
) => {
  try {
    //to check of the recipient has allowed email notifications
    if (
      recipientEmail &&
      (globalDetails?.activeEmails ?? []).includes(recipientEmail)
    ) {
      const params = {
        Source: process.env.SOURCEEMAIL ?? 'careers@eximietas.design',
        Destination: {
          ToAddresses: [recipientEmail],
        },
        Message: {
          Subject: {
            Data: subject,
          },
          Body: {
            Html: {
              Data: body,
            },
          },
        },
      };

      const command = new SendEmailCommand(params);
      const response = await AWS_SES.send(command);

      logger.info('Email sent successfully. Response:', response);
      mailLogger.info({
        topic: subject,
        recipientEmail,
        code: 'ES-SE-1',
      });
      return response;
    }
  } catch (error) {
    logger.error(`Error sending email: to email ${recipientEmail}`, error);
    throw error; //TODO: Re-throw the error to handle it at the calling site if needed.
  }
};
export const sendEmails = (
  recipients: UserAttributes[],
  response: IRequisition,
) => {
  let uniqueEmailObject = {};
  recipients.forEach((user: any) => {
    uniqueEmailObject = {
      ...uniqueEmailObject,
      [user.email]: { ...user },
    };
  });

  [...Object.values(uniqueEmailObject)].forEach(
    ({ email, name, role }: any) => {
      const { subject, body } = getEmailBodyAndSubject(response, name, role);

      sendEmail(email, subject, body)
        .then((response: any) => {
          logger.info(
            `Email sent successfully to ${email}. Response:`,
            response,
          );
          mailLogger.info({
            topic: subject,
            recipientEmail: email,
            code: 'ES-SES-1',
          });
        })
        .catch((error: Error) => {
          logger.error(`Error sending email to ${email}:`, error);
        });
    },
  );
};
export const sendApprovalEmailToStakeHolders = (
  recipients: string[],
  applicantData: any,
  requisitionID: string,
  approvedBy: string,
  hiringManagerEmail: string,
) => {
  recipients.forEach((email: any) => {
    const subject = OFFER_APPROVED_SUBJECT;
    let body = getTemplateForHRHeadAndFinance({
      applicantData,
      requisitionID,
      approvedBy,
    });
    if (email === hiringManagerEmail) {
      body = getTemplateForHiringManager({
        applicantData,
        requisitionID,
        approvedBy,
      });
    }

    sendEmail(email, subject, body)
      .then((response: any) => {
        logger.info(`Email sent successfully to ${email}. Response:`, response);
        mailLogger.info({
          topic: subject,
          recipientEmail: email,
          code: 'ES-SAETS-1',
        });
      })
      .catch((error: Error) => {
        logger.error(`Error sending email to ${email}:`, error);
      });
  });
};

//sent to candidate and recruiter's email is in cc
export const sendEmailWithCc = async (
  recipientEmail: string,
  ccEmail: string,
  emailSubject: string,
  emailBody: string,
) => {
  try {
    const params = {
      Source: process.env.SOURCEEMAIL ?? 'careers@eximietas.design',
      Destination: {
        ToAddresses: [recipientEmail],
        CcAddresses: ccEmail ? [ccEmail] : [],
      },
      ReplyToAddresses: ccEmail ? [ccEmail] : [],
      Message: {
        Subject: {
          Data: emailSubject,
        },
        Body: {
          Html: {
            Data: emailBody,
          },
        },
      },
    };

    const command = new SendEmailCommand(params);
    const response = await AWS_SES.send(command);

    logger.info('Email sent successfully. Response:', response);
    mailLogger.info({
      topic: 'Support Ticket',
      recipientEmail,
      code: 'ES-STE-1',
    });
    return response;
  } catch (error) {
    logger.error(
      `Error sending email to ${recipientEmail} and ${ccEmail}`,
      error,
    );
    throw error;
  }
};
//to send support tickets in email to support email ID
export const sendEmailWithAttachments = async (
  supportEmail: string,
  emailSubject: string,
  emailBody: string,
  attachments: any[],
  ccEmail: string,
) => {
  try {
    let mailAttachments = [];

    for (const attachment of attachments) {
      const presignedUrlLink = await getS3DocumentURL({
        Key: attachment.key,
        Expires: 24 * 60 * 60 * 7,
      });

      if (!presignedUrlLink.success) {
        throw new Error('Unable to get the presigned URL link.');
      }

      const response = await fetch(presignedUrlLink.data as string);
      const arrayBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(arrayBuffer).toString('base64');

      mailAttachments.push({
        filename: attachment.fileName,
        content: base64Data,
        encoding: 'base64',
      });
    }

    const boundary = `----=_Part_${new Date().getTime()}`;
    const attachmentParts = mailAttachments
      .map(
        (attachment) => `
--${boundary}
Content-Type: application/octet-stream; name="${attachment.filename}"
Content-Description: ${attachment.filename}
Content-Disposition: attachment; filename="${attachment.filename}"; size=${Buffer.byteLength(attachment.content)}
Content-Transfer-Encoding: base64

${attachment.content}
`,
      )
      .join('\n');

    const emailBodyWithAttachments = `
--${boundary}
Content-Type: text/html; charset=UTF-8
Content-Transfer-Encoding: 7bit

${emailBody}
${attachmentParts}
--${boundary}--
    `;

    const rawEmailParams = {
      Source: envConfiguration.SOURCEEMAIL ?? 'careers@eximietas.design',
      Destinations: [supportEmail, ccEmail],
      RawMessage: {
        Data: Buffer.from(
          `From: ${envConfiguration.SOURCEEMAIL ?? 'careers@eximietas.design'}
To: ${supportEmail}
Cc:${ccEmail}
Subject: ${emailSubject}
MIME-Version: 1.0
Content-Type: multipart/mixed; boundary="${boundary}"

${emailBodyWithAttachments}`,
        ),
      },
    };

    const command = new SendRawEmailCommand(rawEmailParams);
    const response = await AWS_SES.send(command);

    logger.info(
      'Email with attachments sent successfully. Response:',
      response,
    );
    mailLogger.info({
      topic: 'Suppport Ticket',
      recipientEmail: ccEmail,
      code: 'ES-SEWA-1',
    });
    return response;
  } catch (err) {
    logger.error('Error sending email with attachments :', err);
    throw err;
  }
};
