import { ISupportAttributes } from 'database/models/support';
import { envConfiguration } from '../configs/env.config';
import { frontendURL, roles } from './constants.utils';
import {
  getFormattedDateForMail,
  getFormattedDateForSupportMail,
} from './functions.utils';

interface IInterviewReschedule {
  panelistName: string;
  interviewLink: string;
  date: string;
  startTime: string;
  endTime: string;
  interviewType: string;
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
}
export function getRescheduleInterviewTemplate({
  panelistName,
  interviewLink,
  date,
  startTime,
  endTime,
  interviewType,
}: IInterviewReschedule) {
  return `<p>Hello ${panelistName},</p><p> Your interview has been rescheduled. Here are the details:</p><p>Interview Link: ${interviewLink || '--'}</p><p>Interview Type: ${interviewType || '--'}</p><p>Date: ${getFormattedDateForMail(date)}</p><p>Time: ${startTime} - ${endTime}</p>`;
}
export function getScheduleInterviewTemplate({
  panelistName,
  interviewLink,
  date,
  startTime,
  endTime,
  interviewType,
}: IInterviewReschedule) {
  return `<p>Hello ${panelistName},</p><p> You have a new interview scheduled. Here are the details:</p><p>Interview Link: ${interviewLink || '--'}</p><p>Interview Type: ${interviewType || '--'}</p><p>Date: ${getFormattedDateForMail(date)}</p><p>Time: ${startTime} - ${endTime}</p>`;
}
export function getApplicantMailTemplate({
  applicantName,
  interviewLink,
  date,
  startTime,
  endTime,
  interviewType,
}: IApplicantMailScheduleTemplate) {
  return `<p>Hello ${applicantName},</p><p> Your interview has been schedule. Here are the details:</p><p>Interview Link: ${interviewLink || '--'}</p><p>Interview Type: ${interviewType || '--'}</p><p>Date: ${getFormattedDateForMail(date)}</p><p>Time: ${startTime} - ${endTime}</p>`;
}
export function getHiringMangerMailTemplateOnApplicationAddition({
  applicantData,
  requisitionTitle,
  hiringMangerName,
  roleOfHiringManager,
}: IHiringManagerMailTemplateInterface) {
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
    </style>
    <p>Hi ${hiringMangerName?.name ?? 'There'},</p>
    <p>A new applicant has been added to the requisition RQ-${applicantData.requisitionID}. Below are the high level details for your reference.</p>
    <table>
    <tr>
            <td><strong>Applied for</strong></td>
            <td>${requisitionTitle ?? ''}</td>
        </tr>
        <tr>
            <td><strong>Application ID</strong></td>
            <td>${applicantData?.applicationID ?? ''}</td>
        </tr>
        <tr>
            <td><strong>Applicant name</strong></td>
            <td>${applicantData?.name ?? ''}</td>
        </tr>
        <tr>
            <td><strong>Created by</strong></td>
            <td>${applicantData?.createdBy ?? ''}</td>
        </tr>
    </table>
    ${
      roleOfHiringManager === roles.HIRING_MANAGER
        ? `<div><p>Please click <a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisitionDetails/${applicantData.requisitionID}?page=0'>here</a> to select/reject the application.</p><p>-- XceedHire</p></div>`
        : `<div><p>Please click <a href='https://${frontendURL[envConfiguration.ENVIRONMENT]}/ApprovalFlow/${applicantData.requisitionID}?page=0'>here</a> to view the application details.</p><p>-- XceedHire</p></div>`
    }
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
