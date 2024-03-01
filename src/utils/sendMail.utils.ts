import { UserAttributes } from "database/models/User.models";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

require('dotenv').config()


const SES_CONFIG: {
  credentials:any;
  region: string;
} = {
  credentials: {
    accessKeyId: process.env.ACCESSKEYID,
    secretAccessKey: process.env.SECRETKEYID,
  },
  region: process.env.AWS_REGION || 'us-east-1', // Replace 'us-east-1' with your default region
};


const AWS_SES = new SESClient(SES_CONFIG);

const sendEmail = async (recipientEmail:string, name:string) => {
    try {
        const params = {
            Source: 'ashis.dash+2@eximietas.design',
            Destination: {
                ToAddresses: [recipientEmail],
            },
            Message: {
                Subject: {
                    Data: `Hello, ${name}!`,
                },
                Body: {
                    Html: {
                        Data: `
                            <html>
                                <h1>Details of email here.</h1>
                            </html>
                        `,
                    },
                }
            },
            
        };

        const command = new SendEmailCommand(params);
        const response = await AWS_SES.send(command);
        
        console.log("Email sent successfully. Response:", response);
        return response;
    } catch (error) {
        console.error("Error sending email:", error);
        throw error; // Re-throw the error to handle it at the calling site if needed.
    }
};
export const sendEmails = (recipients:UserAttributes[]) => {
  recipients.forEach(({ email, name }) => {
    sendEmail(email, name)
      .then((response: any) => {
        console.log(`Email sent successfully to ${email}. Response:`, response);
      })
      .catch((error: Error) => {
        console.error(`Error sending email to ${email}:`, error);
      });
  });
};


