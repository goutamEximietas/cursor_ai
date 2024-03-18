//functions
import { IRequisition } from 'database/models/Requisition.models';
import { User } from '../database/models/User.models';
import { roles } from './constants.utils';

export let panelistEmails: any;
export async function fetchPanelistEmails() {
  try {
    const panelists = await User.findAll({
      where: {
        role: 'PANELIST',
      },
      attributes: ['email'],
    });
    panelistEmails = panelists.map((user) => user.getDataValue('email'));
  } catch (error) {
    panelistEmails = [];
  }
}

export function getEmailBodyAndSubject(
  response: IRequisition,
  name: String,
  role: string,
) {
    let subject,body;
  if (role !== roles.HIRING_MANAGER) {
     subject = `Review New Requisition - ${response.requisitionID}`;
     body = `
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
<p>Please click <a href="https://dev.stovl.co.in/ApprovalFlow/${response.requisitionID}">here</a> to approve / reject.</p>    <p>-- XceedHire</p>
</html>
`;
  } else {
     subject = `Assigned to New Requisition - ${response.requisitionID}`;
     body = `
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
<p>You have been assigned to a new requisition. Below are the high level details for your reference.</p>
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
<p>Please click <a href="https://dev.stovl.co.in/requisitionDetails/${response.requisitionID}">here</a> to see full details.</p>    <p>-- XceedHire</p>
</html>
`;
  }

  return { subject, body };
}
export function compareTimes(time1: string, time2: string) {
    const [hours1, minutes1, seconds1] = time1.split(':').map(Number);
    const [hours2, minutes2, seconds2] = time2.split(':').map(Number);

    if (hours1 !== hours2) {
        return hours1 < hours2;
    } else if (minutes1 !== minutes2) {
        return minutes1 < minutes2;
    } else {
        return seconds1 < seconds2;
    }
}


