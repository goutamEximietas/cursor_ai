import { DateOnlyDataType } from 'sequelize';
import { envConfiguration } from '../configs/env.config';
import { ISupportAttributes } from '../database/models/support';
import { UserAttributes } from '../database/models/User.models';
import { frontendURL, roles } from './constants.utils';
import {
  getFormattedDate,
  getFormattedDateForSupportMail,
  getNameFromEmail,
  getOfferNumber,
} from './functions.utils';

interface IInterviewReschedule {
  panelistName: string;
  interviewLink: string;
  date: string;
  startTime: string;
  endTime: string;
  interviewType: string;
}

interface IBuOwnerDetailsForMail {
  email: string;
  name: string;
}

interface IApplicantDataForEmail {
  designation: string;
  applicationID: string | number;
  name: string;
  grade: string;
  ctc: number;
  dateOfJoining?: DateOnlyDataType;
  fixedCTC: number;
  variableCTC: number;
  joiningBonus: number;
  joiningBonusClauses: string | null;
  joiningLocation: string;
  stocks: string | null;
  manager: string;
  businessUnit?: string;
}
interface IApplicantMailScheduleTemplate {
  applicantName: string;
  interviewLink: string;
  date: string;
  startTime: string;
  endTime: string;
  interviewType: string;
}
interface IHiringManagerMailTemplateInterface {
  applicantData: any;
  requisitionTitle: string;
  hiringMangerName: any;
  roleOfHiringManager: string;
  businessUnit: string | null;
}
interface IBuOfferApprovalMailTemplate {
  applicantData: IApplicantDataForEmail;
  requisitionID: number;
  createdBy: string;
}
interface IStakeHolderApprovalMailTemplate {
  applicantData: IApplicantDataForEmail;
  requisitionID: string;
  approvedBy: string;
}

export function getHiringMangerMailTemplateOnApplicationAddition({
  applicantData,
  requisitionTitle,
  hiringMangerName,
  roleOfHiringManager,
  businessUnit,
}: IHiringManagerMailTemplateInterface) {
  return `<html lang="en">

<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <table style="width: 100%; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);">
        <tr>
            <td>
                <p>Hi ${hiringMangerName?.name ?? 'There'},</p>
                <p>A new applicant has been added to the requisition <b>RQ-${applicantData.requisitionID}</b>. Below are the high-level details for your reference.</p>
            </td>
        </tr>
        <tr>
            <td>
                <h3 style="color: #555;">Details:</h3>
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Applied for</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${requisitionTitle ?? ''}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Business Unit</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${businessUnit ?? ''}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Application ID</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${applicantData?.applicationID ?? ''}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Applicant name</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${applicantData?.name ?? ''}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Created by</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${applicantData?.createdBy ?? ''}</strong></td>
                    </tr>
                </table>
            </td>
        </tr>
        <tr>
            <td>
             ${
               envConfiguration.FRONTEND_VERSION ===
               envConfiguration.NEW_FRONTEND_VERSION
                 ? `<div><p>Please click <a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisition/${applicantData.requisitionID}?page=0' style="color: #007BFF; text-decoration: none;">here</a> to select/reject the application.</p></div>`
                 : roleOfHiringManager === roles.HIRING_MANAGER
                   ? `<div><p>Please click <a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisitionDetails/${applicantData.requisitionID}?page=0' style="color: #007BFF; text-decoration: none;">here</a> to select/reject the application.</p></div>`
                   : `<div><p>Please click <a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/ApprovalFlow/${applicantData.requisitionID}?page=0' style="color: #007BFF; text-decoration: none;">here</a> to view the application details.</p></div>`
             }
            </td>
        </tr>
        <tr>
            <td>
                <p><strong>-- XceedHire</strong></p>
            </td>
        </tr>
    </table>
</body>

</html>
`;
}

export function getSupportEmailTemplate(data: ISupportAttributes) {
  return `
    <html>
    <style>
        .container {
            width: 100%;
            display: flex;
            flex-direction:column;
            border-collapse: collapse;
        }
        .row {
            display: flex;
            align-items:center;
            border-bottom: 1px solid #ddd;
        }
        .cell-1 {
            width:25%;
            padding: 8px;
            text-align: left;
            background-color: #f2f2f2;
            font-weight: bold;
        }
        .cell-2 {
            flex: 3;
            padding: 8px;
            text-align: left;
            background-color: #fff; 
        }
    </style>
    <p>Hi All,</p>
    <p>A new support ticket was added. Below are the high-level details for your reference.</p>
    <table class="container">
        <tr class="row">
            <td class="cell-1"><strong>Support ID:</strong></div>
            <td class="cell-2">${data?.supportID ?? ''}</div>
        </tr>
        <tr class="row">
            <td class="cell-1"><strong>Message:</strong></div>
            <td class="cell-2">${data?.message ?? ''}</div>
        </tr>
        <tr class="row">
            <td class="cell-1"><strong>Created By:</strong></div>
            <td class="cell-2">${data?.createdBy ?? ''}</div>
        </tr>
        <tr class="row">
            <td class="cell-1"><strong>Created At:</strong></div>
            <td class="cell-2">${getFormattedDateForSupportMail(data?.createdAt ?? '') ?? ''}</div>
        </tr>
    </table>
    <p>-- XceedHire</p>
</html>`;
}

export function getTemplateForBUOfferApproval({
  applicantData,
  requisitionID,
  createdBy,
  // buOwnerDetails,
}: IBuOfferApprovalMailTemplate) {
  return `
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
        .row {
            display: flex;
            align-items:center;
            border-bottom: 1px solid #ddd;
        }
    </style>
    <p>Hi There,</p>
    <p>A new offer has been generated for requisition RQ-${requisitionID ?? '--'}. Below are the high level details for your reference.</p>
    <table>
        <tr>
            <td><strong>Offer Number</strong></td>
            <td>${getOfferNumber(requisitionID, applicantData.applicationID)}</td>
        </tr> 
        <tr>
            <td><strong>Name</strong></td>
            <td>${applicantData?.name ?? 'Applicant Name'}</td>
        </tr>
        <tr>
            <td><strong>Designation</strong></td>
            <td>${applicantData?.designation ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Grade</strong></td>
            <td>${applicantData?.grade ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Date of joining</strong></td>
            <td>${getFormattedDate(applicantData?.dateOfJoining as unknown as string) ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Joining Location</strong></td>
            <td>${applicantData?.joiningLocation ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>CTC</strong></td>
            <td>${applicantData?.ctc ?? ''} LPA</td>
        </tr>
         <tr>
            <td><strong>Fixed</strong></td>
            <td>${applicantData?.fixedCTC ?? ''} LPA</td>
        </tr>
          <tr>
            <td><strong>Variable</strong></td>
            <td>${applicantData?.variableCTC ?? ''} LPA</td>
        </tr>
          </tr>
          <tr>
            <td><strong>Joining Bonus</strong></td>
            <td>${applicantData?.joiningBonus ?? '--'} in Lakhs</td>
        </tr>
      ${
        applicantData.joiningBonus
          ? `<tr class="row">
      <td><strong>Joining Bonus Clause </strong></td >
        <td>${applicantData?.joiningBonusClauses ?? '--'} </td>
          </tr>`
          : ''
      }
       <tr class="row">
            <td><strong>Stock Options</strong></td>
            <td>${applicantData?.stocks ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>Reporting Manager</strong></td>
            <td>${getNameFromEmail(applicantData?.manager ?? '--')}</td>
        </tr>
         <tr>
            <td><strong>Created By</strong></td>
            <td>${getNameFromEmail(createdBy ?? '--')}</td>
        </tr>
</table>
 <div><p>Please click <a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/applicationProfile/${applicantData.applicationID}'>here</a> to approve/reject the generated offer.</p><p>-- XceedHire</p></div>
</html>
  `;
}
export function getTemplateForTaHeadOfferApproval({
  applicantData,
  requisitionID,
  createdBy,
}: IBuOfferApprovalMailTemplate) {
  return `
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
        .row {
            display: flex;
            align-items:center;
            border-bottom: 1px solid #ddd;
        }
    </style>
    <p>Hi There,</p>
    <p>A new offer has been generated for requisition RQ-${requisitionID ?? '--'}. Below are the high level details for your reference.</p>
    <table>
        <tr>
            <td><strong>Offer Number</strong></td>
            <td>${getOfferNumber(requisitionID, applicantData.applicationID)}</td>
        </tr> 
        <tr>
            <td><strong>Name</strong></td>
            <td>${applicantData?.name ?? 'Applicant Name'}</td>
        </tr>
        <tr>
            <td><strong>Designation</strong></td>
            <td>${applicantData?.designation ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Grade</strong></td>
            <td>${applicantData?.grade ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Date of joining</strong></td>
            <td>${getFormattedDate(applicantData?.dateOfJoining as unknown as string) ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Joining Location</strong></td>
            <td>${applicantData?.joiningLocation ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>CTC</strong></td>
            <td>${applicantData?.ctc ?? ''} LPA</td>
        </tr>
         <tr>
            <td><strong>Fixed</strong></td>
            <td>${applicantData?.fixedCTC ?? ''} LPA</td>
        </tr>
          <tr>
            <td><strong>Variable</strong></td>
            <td>${applicantData?.variableCTC ?? ''} LPA</td>
        </tr>
          </tr>
          <tr>
            <td><strong>Joining Bonus</strong></td>
            <td>${applicantData?.joiningBonus ?? '--'} in Lakhs</td>
        </tr>
      ${
        applicantData.joiningBonus
          ? `<tr class="row">
      <td><strong>Joining Bonus Clause </strong></td >
        <td>${applicantData?.joiningBonusClauses ?? '--'} </td>
          </tr>`
          : ''
      }
       <tr class="row">
            <td><strong>Stock Options</strong></td>
            <td>${applicantData?.stocks ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>Reporting Manager</strong></td>
            <td>${getNameFromEmail(applicantData?.manager ?? '--')}</td>
        </tr>
         <tr>
            <td><strong>Created By</strong></td>
            <td>${getNameFromEmail(createdBy ?? '--')}</td>
        </tr>
</table>
 <div><p>Please click <a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/applicationProfile/${applicantData.applicationID}'>here</a> to approve/reject the generated offer.</p><p>-- XceedHire</p></div>
</html>
  `;
}
export function getTemplateForHRHeadAndFinance({
  applicantData,
  requisitionID,
  approvedBy,
}: IStakeHolderApprovalMailTemplate) {
  return `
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
        .row {
            display: flex;
            align-items:center;
            border-bottom: 1px solid #ddd;
        }
    </style>
    <p>Hi there,</p>
    <p>A new offer has been approved by ${getNameFromEmail(approvedBy)} for requisition RQ-${requisitionID}. Below are the high level details for your reference.</p>
    <table>
      <tr>
            <td><strong>Offer Number</strong></td>
            <td>${getOfferNumber(requisitionID, applicantData.applicationID)}</td>

        </tr>
       <tr>
            <td><strong>Business Unit</strong></td>
            <td>${applicantData?.businessUnit ?? 'Business Unit'}</td>
        </tr>
    <tr>
            <td><strong>Name</strong></td>
            <td>${applicantData?.name ?? 'Applicant Name'}</td>
        </tr>
        <tr>
            <td><strong>Designation</strong></td>
            <td>${applicantData?.designation ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Grade</strong></td>
            <td>${applicantData?.grade ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>Date of joining</strong></td>
            <td>${getFormattedDate(applicantData?.dateOfJoining as unknown as string) ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>JoiningLocation</strong></td>
            <td>${applicantData?.joiningLocation ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>CTC</strong></td>
            <td>${applicantData?.ctc ?? ''} LPA</td>
        </tr>
         <tr>
            <td><strong>Fixed</strong></td>
            <td>${applicantData?.fixedCTC ?? ''} LPA</td>
        </tr>
          <tr>
            <td><strong>Variable</strong></td>
            <td>${applicantData?.variableCTC ?? ''} LPA</td>
        </tr>
          </tr>
          <tr>
            <td><strong>Joining Bonus</strong></td>
            <td>${applicantData?.joiningBonus ?? '--'} in Lakhs</td>
        </tr>
      ${
        applicantData.joiningBonus
          ? `<tr class="row">
      <td><strong>Joining Bonus Clause </strong></td >
        <td>${applicantData?.joiningBonusClauses ?? '--'} </td>
          </tr>`
          : ''
      }
       <tr class="row">
            <td><strong>Stock Options</strong></td>
            <td>${applicantData?.stocks ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>Reporting Manager</strong></td>
            <td>${getNameFromEmail(applicantData?.manager ?? '--')}</td>
        </tr>
</table><p>-- XceedHire</p>
</html>
  `;
}

export function getTemplateForHiringManager({
  applicantData,
  requisitionID,
  approvedBy,
}: IStakeHolderApprovalMailTemplate) {
  return `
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
        .row {
            display: flex;
            align-items:center;
            border-bottom: 1px solid #ddd;
        }
    </style>
    <p>Hi there,</p>
    <p>A new offer has been approved by ${getNameFromEmail(approvedBy)} for requisition RQ-${requisitionID}. Below are the high level details for your reference.</p>
    <table>
        <tr>
            <td><strong>Offer Number</strong></td>
            <td>${getOfferNumber(requisitionID, applicantData.applicationID)}</td>
        </tr>
        <tr>
            <td><strong>Business Unit</strong></td>
            <td>${applicantData?.businessUnit ?? 'Business Unit'}</td>
        </tr>
        <tr>
            <td><strong>Name</strong></td>
            <td>${applicantData?.name ?? 'Applicant Name'}</td>
        </tr>
        <tr>
            <td><strong>Designation</strong></td>
            <td>${applicantData?.designation ?? '--'}</td>
        </tr>
        <tr>
            <td><strong>Grade</strong></td>
            <td>${applicantData?.grade ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>Date of joining</strong></td>
            <td>${getFormattedDate(applicantData?.dateOfJoining as unknown as string) ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>Joining Location</strong></td>
            <td>${applicantData?.joiningLocation ?? '--'}</td>
        </tr>
         <tr>
            <td><strong>Reporting Manager</strong></td>
            <td>${getNameFromEmail(applicantData?.manager ?? '--')}</td>
        </tr>
</table><p>-- XceedHire</p>
</html>
  `;
}

type templateForRecruiter = {
  requisitionID: number;
  candidateID: number;
  name: string;
  applicationID: number;
  previousState: string;
  currentState: string;
  updatedOn: string;
  screenRejectReason?: string;
};
export function emailTemplateForRecruiter({
  requisitionID,
  candidateID,
  name,
  applicationID,
  previousState,
  currentState,
  updatedOn,
  screenRejectReason,
}: templateForRecruiter) {
  return `<html lang="en">

<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">

    <table style="width: 100%; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; box-shadow: 0 0 10px rgba(0,0,0,0.1);">
        <tr>
            <td>
                <p>Hi there,</p>
                <p>The application status for <strong>${name ?? '--'}</strong> has been updated.</p>
            </td>
        </tr>
        <tr>
            <td>
                <h3 style="color: #555;">Details:</h3>
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                   
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Requisition ID:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${requisitionID ?? '--'}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Candidate ID:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${candidateID ?? '--'}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Application ID:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${applicationID ?? '--'}</strong></td>
                    </tr>
                    ${
                      previousState
                        ? `<tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Previous Status:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${previousState ?? '--'}</strong></td>
                    </tr>`
                        : ''
                    }
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Current Status:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${currentState ?? '--'}</strong></td>
                    </tr>
                     ${
                       screenRejectReason
                         ? `<tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Reject Reason:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${screenRejectReason ?? '--'}</strong></td>
                    </tr>`
                         : ''
                     }
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Updated On:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${updatedOn ?? '--'}</strong></td>
                    </tr>
                </table>
            </td>
        </tr>
        <tr>
            <td>
                <p style="margin-top: 20px;">Please take any necessary action or review the application in your dashboard.</p>
              
                <p><strong>--XceedHire</strong></strong></p>
            </td>
        </tr>
    </table>
</body>
`;
}
type templateForRecruiterForScreenSelect = {
  requisitionID: number;
  candidateID: number;
  name: string;
  applicationID: number;
  previousState: string;
  currentState: string;
  updatedOn: string;
  screenSelectReason?: string;
};
export function emailTemplateForRecruiterForScreenSelect({
  requisitionID,
  candidateID,
  name,
  applicationID,
  previousState,
  currentState,
  updatedOn,
  screenSelectReason,
}: templateForRecruiterForScreenSelect) {
  return `<html lang="en">

<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">

    <table style="width: 100%; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; box-shadow: 0 0 10px rgba(0,0,0,0.1);">
        <tr>
            <td>
                <p>Hi there,</p>
                <p>The application status for <strong>${name ?? '--'}</strong> has been updated.</p>
            </td>
        </tr>
        <tr>
            <td>
                <h3 style="color: #555;">Details:</h3>
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Requisition ID:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${requisitionID ?? '--'}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Candidate ID:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${candidateID ?? '--'}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Application ID:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${applicationID ?? '--'}</strong></td>
                    </tr>
                    ${
                      previousState
                        ? `<tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Previous Status:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${previousState ?? '--'}</strong></td>
                    </tr>`
                        : ''
                    }
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Current Status:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${currentState ?? '--'}</strong></td>
                    </tr>
                     ${
                       screenSelectReason
                         ? `<tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Select Reason:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${screenSelectReason ?? '--'}</strong></td>
                    </tr>`
                         : ''
                     }
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">Updated On:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>${updatedOn ?? '--'}</strong></td>
                    </tr>
                </table>
            </td>
        </tr>
        <tr>
            <td>
                <p style="margin-top: 20px;">Please take any necessary action or review the application in your dashboard.</p>
              
                <p><strong>--XceedHire</strong></strong></p>
            </td>
        </tr>
    </table>
</body>
`;
}
export function getReminderMailForPendingTaskTemplate(
  emailObject: Record<string, any>,
  role: string,
  name: string,
) {
  return `<html lang="en">
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Roboto:ital,wght@0,100;0,300;0,400;0,500;0,700;0,900;1,100;1,300;1,400;1,500;1,700;1,900&display=swap" rel="stylesheet">
    <style>
        table.container {
            width: 100%;
            border-collapse: collapse;
            color: black;
            table-layout: fixed; /* Ensures the table respects the set widths */
        }

        th, td {
            padding: 8px;
            text-align: left;
            border: 1px solid black;
        }

        .cell-1 {
            width: 70px;
            white-space: nowrap;
        }

        .cell-2 {
            width: 200px;
            overflow: hidden;
            white-space: nowrap;

        }

        .cell-2-wrapper {
            overflow-x: auto; /* Enable horizontal scrolling */
            width: 100%; /* Ensure it takes up the full width of .cell-2 */
        }

        .cell-2 a {
            display: inline-block;
            margin-right: 5px;
            white-space: nowrap;
        }
    </style>
</head>
<body class="toplevel">
    <div style="margin: 15px;">
    </div>
    <div style="margin: 20px;">
        <p>Hi ${name ?? 'There'},</p>
        <p>We wanted to bring to your attention a few items that need your input and action on XceedHire.</p>
        <p>Please review and address the following items at your earliest convenience.</p>
        <table class="container">
            ${
              emailObject.requisitions.length > 0
                ? `
                <tr>
                    <td class="cell-1">Requisition action:</td>
                    <td class="cell-2">
                        <div class="cell-2-wrapper">
                          ${
                            envConfiguration.FRONTEND_VERSION ===
                            envConfiguration.NEW_FRONTEND_VERSION
                              ? emailObject.requisitions
                                  .map(
                                    (requisition: { requisitionID: any }) =>
                                      `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisition/${requisition.requisitionID}'>RQ-${requisition.requisitionID}</a>`,
                                  )
                                  .join(', ')
                              : emailObject.requisitions
                                  .map(
                                    (requisition: { requisitionID: any }) =>
                                      `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/ApprovalFlow/${requisition.requisitionID}'>RQ-${requisition.requisitionID}</a>`,
                                  )
                                  .join(', ')
                          }
                        </div>
                    </td>
                </tr>
            `
                : ''
            }
            ${
              emailObject.applications.length > 0
                ? `
                <tr>
                  <td class="cell-1">Screening action:</td>
                  <td class="cell-2">
                    <div class="cell-2-wrapper">
                     ${
                       envConfiguration.FRONTEND_VERSION ===
                       envConfiguration.NEW_FRONTEND_VERSION
                         ? emailObject.applications
                             .map(
                               (application: {
                                 applicationID: number;
                                 requisitionID: number;
                               }) =>
                                 `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisition/${application.requisitionID}'>${application.applicationID}</a>`,
                             )
                             .join(', ')
                         : emailObject.applications
                             .map(
                               (application: {
                                 applicationID: number;
                                 requisitionID: number;
                               }) =>
                                 [
                                   roles.HIRING_MANAGER,
                                   roles.PANELIST,
                                 ].includes(role)
                                   ? `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisitionDetails/${application.requisitionID}'>${application.applicationID}</a>`
                                   : `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/ApprovalFlow/${application.requisitionID}'>${application.applicationID}</a>`,
                             )
                             .join(', ')
                     }
                    </div>
                  </td>
                </tr>
              `
                : ''
            }
            
            ${
              emailObject.feedbacks.length > 0
                ? `
                <tr>
                    <td class="cell-1">Feedback action:</td>
                    <td class="cell-2">
                        <div class="cell-2-wrapper">
                            ${emailObject.feedbacks
                              .map(
                                (feedback: { interviewID: any }) =>
                                  `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/add-feedback/${feedback.interviewID}'>${feedback.interviewID}</a>`,
                              )
                              .join(', ')}
                        </div>
                    </td>
                </tr>
            `
                : ''
            }

            ${
              emailObject.assignRecruiters.length > 0
                ? `
                <tr>
                    <td class="cell-1">Assign recruiter action:</td>
                    <td class="cell-2">
                        <div class="cell-2-wrapper">
                          ${
                            envConfiguration.FRONTEND_VERSION ===
                            envConfiguration.NEW_FRONTEND_VERSION
                              ? emailObject.assignRecruiters
                                  .map(
                                    (requisition: { requisitionID: number }) =>
                                      `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisition/${requisition.requisitionID}'>RQ-${requisition.requisitionID}</a>`,
                                  )
                                  .join(', ')
                              : emailObject.assignRecruiters
                                  .map(
                                    (requisition: { requisitionID: number }) =>
                                      `<a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/ApprovalFlow/${requisition.requisitionID}'>RQ-${requisition.requisitionID}</a>`,
                                  )
                                  .join(', ')
                          }
                        </div>
                    </td>
                </tr>
            `
                : ''
            }
               </table>
        <p style="font-weight: bold; font-size: 15px;">-- <a href="https://${frontendURL[envConfiguration.ENVIRONMENT]}" target="_blank">XceedHire</a></p>
    </div>
</body>
</html>
`;
}

export function getEmailTemplateForHeadHrToAddRecruiters(
  headHrDetails: UserAttributes,
  requisitionDetails: Record<string, string>,
) {
  return `<div style="font-family: Arial, sans-serif; line-height: 1.6;">
   <p>Hi ${headHrDetails.name ?? 'There'},</p>

   <p>A new requisition has been created and requires your attention. Below are the details:</p>

   <div style="margin: 20px 0;">
      <table style="width: 100%; border-collapse: collapse;">
         <tbody>
            <tr>
               <td style="padding: 8px; border: 1px solid #ddd;"><strong>Requisition ID</strong></td>
               <td style="padding: 8px; border: 1px solid #ddd;">${requisitionDetails?.requisitionID ?? '--'}</td>
            </tr>
            <tr>
               <td style="padding: 8px; border: 1px solid #ddd;"><strong>Title</strong></td>
               <td style="padding: 8px; border: 1px solid #ddd;">${requisitionDetails?.title ?? '--'}</td>
            </tr>
            <tr>
               <td style="padding: 8px; border: 1px solid #ddd;"><strong>Business Unit</strong></td>
               <td style="padding: 8px; border: 1px solid #ddd;">${requisitionDetails?.businessUnit ?? '--'}</td>
            </tr>
            <tr>
               <td style="padding: 8px; border: 1px solid #ddd;"><strong>Submitted By</strong></td>
               <td style="padding: 8px; border: 1px solid #ddd;">${requisitionDetails?.createdBy ?? '--'}</td>
            </tr>
            <tr>
               <td style="padding: 8px; border: 1px solid #ddd;"><strong>Submitted Date</strong></td>
               <td style="padding: 8px; border: 1px solid #ddd;">${new Date(requisitionDetails.createdAt).toLocaleString(undefined, { timeZone: 'Asia/Kolkata' })}</td>
            </tr>
         </tbody>
      </table>
   </div>

   ${envConfiguration.FRONTEND_VERSION === envConfiguration.NEW_FRONTEND_VERSION ? `<p>Please <a href="https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisition/${requisitionDetails.requisitionID}" style="color: #007BFF;">click here</a> to add recruiters to this requisition.</p>` : `<p>Please <a href="https://${frontendURL[envConfiguration.ENVIRONMENT]}/ApprovalFlow/${requisitionDetails.requisitionID}" style="color: #007BFF;">click here</a> to add recruiters to this requisition.</p>`}

   <p>-- XceedHire</p>
</div>`;
}

export const generateCandidateScreeningEmailTemplate = (
  name: string,
  applicationID: number,
  otp: string,
  googleFormLink: string,
): string => {
  return `
  <html>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <p>Dear ${name},</p>

      <p>Thank you for your interest in the position. We are processing your application.</p>

      <p>To proceed further, please verify your identity using the following application ID and OTP in the form:</p>
      <h2 style="color: #2c3e50;">OTP: ${otp ?? ''}</h2>
      <h2 style="color: #2c3e50;">Application ID: ${applicationID ?? ''}</h2>

      <p>Next, kindly complete the required details in the following form:</p>
      <p><a href="${googleFormLink}" target="_blank" style="color: #007bff; text-decoration: none;">Complete the Form</a></p>

      <p>If you have any questions, feel free to reach out.</p>

      <p>Best Regards,</p>
      <p><strong>Recruitment Team</strong></p>
      <p><strong>Eximietas Design</strong></p>

    </body>
  </html>
`;
};
