import { envConfiguration } from "../configs/env.config";

interface IInterviewReschedule {
    panelistName: string;
    interviewLink: string;
    date: string,
    startTime: string;
    endTime: string;
}

interface IApplicantMailScheduleTemplate {
    applicantName: string;
    interviewLink: string;
    date: string,
    startTime: string;
    endTime: string;
}
interface IHiringManagerMailTemplateInterface {
    applicantData: any;
    requisitionTitle: string;
    hiringMangerName: any;
}

export function getRescheduleInterviewTemplate({ panelistName, interviewLink, date, startTime, endTime }: IInterviewReschedule) {
    return `<p>Hello ${panelistName},</p><p> Your interview has been rescheduled. Here are the details:</p><p>Interview Link: ${interviewLink}</p><p>Date: ${date}</p><p>Time: ${startTime} - ${endTime}</p>`;
}
export function getScheduleInterviewTemplate({ panelistName, interviewLink, date, startTime, endTime }: IInterviewReschedule) {
    return `<p>Hello ${panelistName},</p><p> You have a new interview scheduled. Here are the details:</p><p>Interview Link: ${interviewLink}</p><p>Date: ${date}</p><p>Time: ${startTime} - ${endTime}</p>`;
}
export function getApplicantMailTemplate({ applicantName, interviewLink, date, startTime, endTime }: IApplicantMailScheduleTemplate) {
    return `<p>Hello ${applicantName},</p><p> Your interview has been schedule. Here are the details:</p><p>Interview Link: ${interviewLink}</p><p>Date: ${date}</p><p>Time: ${startTime} - ${endTime}</p>`;

}
export function getHiringMangerMailTemplateOnApplicationAddition({ applicantData, requisitionTitle, hiringMangerName }: IHiringManagerMailTemplateInterface) {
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
    ${envConfiguration.ENVIRONMENT === 'development' ?
            `<p>Please click <a href="https://dev.stovl.co.in/requisitionDetails/${applicantData.requisitionID}?page=0">here</a> to approve/reject the application.</p><p>-- XceedHire</p>` :
            `<p>Please click <a href="https://xceedhire.eximietasdesign.online/requisitionDetails/${applicantData.requisitionID}?page=0"">here</a> to select/reject the application</p><p>-- XceedHire</p>`}
    </html>
    `;
}
