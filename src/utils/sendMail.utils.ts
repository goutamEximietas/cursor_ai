import { UserAttributes } from 'database/models/User.models';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { IRequisition } from 'database/models/Requisition.models';
import logger from '../logger';
import { getEmailBodyAndSubject } from './functions.utils';

require('dotenv').config();

const SES_CONFIG: {
  credentials: any;
  region: string;
} = {
  credentials: {
    accessKeyId: process.env.ACCESSKEYID,
    secretAccessKey: process.env.SECRETKEYID,
  },
  region: process.env.AWS_REGION || 'us-east-1', // Replace 'us-east-1' with your default region
};

const AWS_SES = new SESClient(SES_CONFIG);

export const sendEmail = async (
  recipientEmail: string,
  subject: string,
  body: string,
) => {
  try {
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
    return response;
  } catch (error) {
    logger.error('Error sending email:', error);
    throw error; // Re-throw the error to handle it at the calling site if needed.
  }
};
export const sendEmails = (
  recipients: UserAttributes[],
  response: IRequisition ,
) => {
  let uniqueEmailObject = {};
  recipients.forEach((user: any) => {
    uniqueEmailObject = {
      ...uniqueEmailObject,
      [user.email]: { ...user },
    }
  });

  [...Object.values(uniqueEmailObject)].forEach(({ email, name, role }: any) => {

    const {subject, body} = getEmailBodyAndSubject(response,name,role);

    sendEmail(email, subject, body)
      .then((response: any) => {
        logger.info(`Email sent successfully to ${email}. Response:`, response);
      })
      .catch((error: Error) => {
        logger.info(`Error sending email to ${email}:`, error);
      });
  });
};
