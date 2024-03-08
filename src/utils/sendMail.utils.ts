import { UserAttributes } from 'database/models/User.models';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { IRequisition } from 'database/models/Requisition.models';
import logger from '../logger';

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
      Source: 'ashis.dash+2@eximietas.design',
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
  recipients.forEach(({ email, name }) => {
    const subject = `Review New Requisition - ${response.requisitionID}`;
    const body = `
    <html>
    <style>
        table {
            width: 100%;
            table-layout: auto;
            border-collapse: collapse;
        }
        td {
            padding: 8px;
            border: 1px solid #ddd;
            text-align: left;
        }
    </style>
    <p>Dear ${name},</p>
    <p>A new requisition is created for your review. Below are the high level details for your reference.</p>
    <table>
        <tr>
            <td><strong>Requisition ID</strong></td>
            <td>${response.requisitionID}</td>
        </tr>
        <tr>
            <td><strong>Title</strong></td>
            <td>${response.title}</td>
        </tr>
        <tr>
            <td><strong>Business Unit</strong></td>
            <td>${response.businessUnit}</td>
        </tr>
        <tr>
            <td><strong>Submitted By</strong></td>
            <td>${response.createdBy}</td>
        </tr>
        <tr>
            <td><strong>Submitted Date</strong></td>
            <td>${response.createdAt}</td>
        </tr>
    </table>
    <p>Please click <a href="https://xceedhire.stovl.co.in/requisition/:${response.requisitionID}">here</a> to approve / reject.</p>
    <p>-- XceedHire</p>
    </html>
    `;

    sendEmail(email, subject, body)
      .then((response: any) => {
        logger.info(`Email sent successfully to ${email}. Response:`, response);
      })
      .catch((error: Error) => {
        logger.info(`Error sending email to ${email}:`, error);
      });
  });
};
