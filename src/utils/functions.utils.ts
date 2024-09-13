//functions
import * as crypto from 'crypto';
import ExcelJS, { Worksheet } from 'exceljs';
import { envConfiguration } from '../configs/env.config';
import { IRequisition } from '../database/models/Requisition.models';
import {
  applicationStatus,
  frontendURL,
  roles,
  STATUS_VIEW,
} from './constants.utils';
import { DateOnlyDataType } from 'sequelize';

const User = require('../database/models/User.models');

export let panelistEmails: any;
export async function fetchPanelistEmails() {
  try {
    const panelists = await User.findAll({
      where: {
        role: 'PANELIST',
      },
      attributes: ['email'],
    });
    panelistEmails = panelists.map((user: any) => user.getDataValue('email'));
  } catch (error) {
    panelistEmails = [];
  }
}

export function generateEncryptedHash(JWTToken: string): string {
  const hash = crypto.createHmac('sha256', envConfiguration.JWT_SECRET);
  hash.update(JWTToken);
  return hash.digest('hex');
}

export function isCurrentDateLesserThanGivenDate(
  currentDate: Date,
  dateToCompare: Date,
) {
  try {
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    const currentDay = currentDate.getDate();

    const givenYear = dateToCompare.getFullYear();
    const givenMonth = dateToCompare.getMonth();
    const givenDay = dateToCompare.getDate();

    if (
      currentYear > givenYear ||
      (currentYear === givenYear && currentMonth > givenMonth) ||
      (currentYear === givenYear &&
        currentMonth === givenMonth &&
        currentDay > givenDay)
    ) {
      return false;
    } else if (
      currentYear < givenYear ||
      (currentYear === givenYear && currentMonth < givenMonth) ||
      (currentYear === givenYear &&
        currentMonth === givenMonth &&
        currentDay < givenDay)
    ) {
      return true;
    } else {
      return true;
    }
  } catch (err) {
    return false;
  }
}
export function getEmailBodyAndSubject(
  response: IRequisition,
  name: String,
  role: string,
) {
  let subject, body;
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
        <td>${new Date(response.createdAt as any).toLocaleString(undefined, { timeZone: 'Asia/Kolkata' })}</td>
    </tr>
</table>
         <p>Please click <a href="https://${frontendURL[envConfiguration.ENVIRONMENT]}/ApprovalFlow/${response.requisitionID}">here</a> to approve/reject.</p><p>-- XceedHire</p>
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
        <td>${new Date(response.createdAt as any).toLocaleString(undefined, { timeZone: 'Asia/Kolkata' })}</td>
    </tr>
</table>
<p>Please click <a href="https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisitionDetails/${response.requisitionID}">here</a> to see full details.</p><p>-- XceedHire</p>        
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

export async function convertJsonArrayToExcel(jsonArray: any): Promise<any> {
  // Create a new Excel workbook
  const wb = new ExcelJS.Workbook();
  const ws: Worksheet = wb.addWorksheet('Sheet 1'); // Explicitly cast to Worksheet type

  // Write headers
  const headers = Object.keys(jsonArray[0]);
  headers.forEach((header, index) => {
    ws.getCell(1, index + 1).value = header; // Using getCell instead of cell
  });

  // Write data
  jsonArray.forEach((obj: any, rowIndex: any) => {
    headers.forEach((header, colIndex) => {
      const value = obj[header];
      ws.getCell(rowIndex + 2, colIndex + 1).value =
        value !== null && value !== undefined ? String(value) : ''; // Using getCell instead of cell
    });
  });

  // Create a buffer to store the Excel file
  const buffer = await wb.xlsx.writeBuffer();
  return buffer;
}

export async function createExcelSheet(
  applications: any[],
  requisitionDetails: Partial<IRequisition>,
) {
  try {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Applications');

    // Define headers for application data
    const feedbackHeaders = getFeedbackHeaders(applications);
    const updatedFeedbackHeaders = feedbackHeaders.map(
      (str) => str + ' Status',
    );
    const feedbackRemarkHeaders = getFeedbackRemarkHeaders(applications);
    const row1Values = [
      'Requisition ID',
      'Client',
      'Project',
      'Candidate ID',
      'ApplicationID',
      'Name',
      'Email',
      'Phone',
      'Application Status',
      'Skills',
      'Current CTC',
      'Expected CTC',
      'Notice Period',
      'Experience',
      ...updatedFeedbackHeaders,
      // ...feedbackRemarkHeaders,
    ];
    ws.getRow(1).values = row1Values;

    // TODO: Set background color of all headers to purple
    ws.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'D3D3D3' }, // Light Grey color
    };
    const allColumns = row1Values;
    allColumns.forEach((col, index) => {
      if (col === 'Name' || 'Phone')
        ws.getColumn(index + 1).width = col.length + 10;
      else if (col === 'Interview Rounds' || 'Email' || 'Skills')
        ws.getColumn(index + 1).width = col.length + 20;
      else ws.getColumn(index + 1).width = col.length;
    });
    ws.views = [
      {
        state: 'frozen',
        xSplit: 0,
        ySplit: 1, // Freeze the first row
        topLeftCell: 'A2', // Cell below the frozen row
      },
    ];

    // Iterate through each application
    applications.forEach((application, rowIndex) => {
      const {
        applicationID,
        name,
        applicationStatus,
        candidateID,
        email,
        phone,
        skills,
        currentCTC,
        expectedCTC,
        noticePeriod,
        experience,
        requisitionID,
        countryCode = '+91',
      } = application;
      const feedbackValues = getFeedbackValues(application, feedbackHeaders);
      ws.addRow([
        requisitionID,
        requisitionDetails?.client ?? '--',
        requisitionDetails?.project ?? '--',
        candidateID,
        applicationID,
        name,
        email,
        // phone.countryCode + phone.number,
        (countryCode || '+91') + phone,
        STATUS_VIEW?.[applicationStatus] ??
          `Round ${applicationStatus.split('-')[0].replace('L', '')}-${applicationStatus.split('-')[1].toLowerCase()}`,
        skills.join(', '),
        currentCTC,
        expectedCTC,
        Number(noticePeriod),
        experience,
        ...feedbackValues,
      ]);
    });

    // Save the workbook to a buffer
    const buffer = await wb.xlsx.writeBuffer();
    return buffer;
  } catch (err) {
    return {
      success: false,
      data: null,
      message: 'Error while generating report',
    };
  }
}

export async function createExcelSheetForRequisitionIDs(
  applicationsOfRequisitions: any[],
  requisitionDetails: string[],
) {
  try {
    // console.log({ requisitionDetails });
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Applications');

    // Define headers for application data
    // const feedbackHeaders = getFeedbackHeadersByRoundNumber(applicationsOfRequisitions[0]);
    // console.log({feedbackHeaders})
    const feedbackHeadersToShow = [
      'L1',
      'L2',
      'L3',
      'L4',
      'L5',
      'L6',
      'L7',
      'L8',
    ];
    const updatedFeedbackHeaders = feedbackHeadersToShow.map(
      (str) => str + ' Status',
    );
    const feedbackRemarkHeaders = getFeedbackRemarkHeaders(
      applicationsOfRequisitions[0],
    );
    const row1Values = [
      'Requisition ID',
      'Business Unit',
      'Title',
      'Added By',
      'Added On',
      'Client',
      'Project',
      'Candidate ID',
      'ApplicationID',
      'Name',
      'Email',
      'Phone',
      'Application Status',
      'Skills',
      'Current CTC',
      'Expected CTC',
      'Notice Period',
      'Experience',
      ...updatedFeedbackHeaders,
      // ...feedbackRemarkHeaders,
    ];
    const allColumns = row1Values;
    allColumns.forEach((col, index) => {
      if (col === 'Name' || 'Phone')
        ws.getColumn(index + 1).width = col.length + 10;
      else if (col === 'Interview Rounds' || 'Email' || 'Skills')
        ws.getColumn(index + 1).width = col.length + 20;
      else ws.getColumn(index + 1).width = col.length;
    });
    const nthRow = ws.addRow(row1Values);
    nthRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'D3D3D3' }, // Light Grey color
    };
    // Iterate through each application
    applicationsOfRequisitions.forEach((requisition, rowIndex) => {
      // console.log(x)
      if (requisition.length > 0) {
        // console.log("true")
        // console.log({requisition})
        const feedbackHeaders = getFeedbackHeadersByRoundNumber(requisition);
        // console.log({feedbackHeaders})
        // const updatedFeedbackHeaders = feedbackHeaders.map(
        //   (str) => str + ' Status',
        // );
        // const feedbackRemarkHeaders = getFeedbackRemarkHeaders(requisition);
        // const nthRowValues = [
        //   'Requisition ID',
        //   'Business Unit',
        //   'Title',
        //   'Added By',
        //   'Added On',
        //   'Client',
        //   'Project',
        //   'Candidate ID',
        //   'ApplicationID',
        //   'Name',
        //   'Email',
        //   'Phone',
        //   'Application Status',
        //   'Skills',
        //   'Current CTC',
        //   'Expected CTC',
        //   'Notice Period',
        //   'Experience',
        //   ...updatedFeedbackHeaders,
        //   // ...feedbackRemarkHeaders,
        // ];
        // const nthRow = ws.addRow(nthRowValues);
        // nthRow.fill = {
        //   type: 'pattern',
        //   pattern: 'solid',
        //   fgColor: { argb: 'D3D3D3' }, // Light Grey color
        // };
        requisition.forEach((application: any, rowIndex: any) => {
          const {
            applicationID,
            name,
            applicationStatus,
            candidateID,
            email,
            phone,
            skills,
            currentCTC,
            expectedCTC,
            noticePeriod,
            experience,
            requisitionID,
            createdBy,
            createdAt,
            countryCode = '+91',
          } = application;
          const feedbackValues = getFeedbackValuesByRoundNumber(
            application,
            feedbackHeaders,
          );
          // console.log({feedbackHeaders})
          ws.addRow([
            findDesignationByID(requisitionDetails, requisitionID),
            findBusinessUnitByID(requisitionDetails, requisitionID),
            findTitleByRequisitionID(requisitionDetails, requisitionID),
            createdBy,
            new Date(createdAt),
            findClientByRequisitionID(requisitionDetails, requisitionID),
            findProjectByRequisitionID(requisitionDetails, requisitionID),
            candidateID,
            applicationID,
            name,
            email,
            phone ? (countryCode || '+91') + phone : '',
            // STATUS_VIEW?.[applicationStatus] ??
            //   `Round ${applicationStatus.split('-')[0].replace('L', '')}-${applicationStatus.split('-')[1].toLowerCase()}`,
            applicationStatus,
            skills.join(', '),
            currentCTC ?? '--',
            expectedCTC ?? '--',
            noticePeriod === null || noticePeriod === ''
              ? '--'
              : Number(noticePeriod),
            experience ?? '--',
            ...feedbackValues,
          ]);
        });
      }
    });

    // Save the workbook to a buffer
    const buffer = await wb.xlsx.writeBuffer();
    return buffer;
  } catch (err) {
    // console.log({err})
    return {
      success: false,
      data: null,
      message: 'Error while generating report',
    };
  }
}

// Function to get feedback headers
function getFeedbackHeaders(applications: any[]): string[] {
  const feedbackHeaders = new Set<string>();
  applications.forEach((application) => {
    application.Feedbacks.forEach((feedback: any) => {
      feedbackHeaders.add(feedback.dataValues.roundName);
    });
  });
  return [...feedbackHeaders];
}
function getFeedbackHeadersByRoundNumber(applications: any[]): string[] {
  const feedbackHeaders = new Set<string>();
  applications.forEach((application) => {
    application.Feedbacks.forEach((feedback: any) => {
      // console.log({feedback})
      feedbackHeaders.add(feedback.dataValues.roundNumber);
    });
  });
  return [...feedbackHeaders];
}
//Function to get the Feedback Remark Headers
function getFeedbackRemarkHeaders(applications: any[]): string[] {
  const feedbackRemarkHeaders = new Set<string>();
  applications.forEach((application) => {
    application.Feedbacks.forEach((feedback: any) => {
      feedbackRemarkHeaders.add(feedback.dataValues.roundName + ' Remark');
    });
  });
  return [...feedbackRemarkHeaders];
}

// Helper function to get feedback values for an application
function getFeedbackValues(application: any, feedbackHeaders: string[]): any[] {
  // console.log({application,feedbackHeaders})
  const feedbackValues: any[] = [];
  const feedbacks = application.Feedbacks;
  const feedbackMap = new Map<string, any>();

  // Map feedbacks by roundName
  feedbacks.forEach((feedback: any) => {
    feedbackMap.set(feedback.dataValues.roundName, feedback.dataValues);
  });

  // Populate feedback values array with undefined if feedback is not present for a round
  feedbackHeaders.forEach((header) => {
    const feedback = feedbackMap.get(header);
    if (feedback) {
      feedbackValues.push(STATUS_VIEW[feedback.feedbackStatus]); // Put feedbackStatus under roundName
    } else {
      feedbackValues.push(undefined);
    }
  });

  // Add overallRemarks after all feedbackStatus values
  // feedbackValues.push(
  //   ...feedbacks.map((feedback: any) => feedback.overallRemarks),
  // );

  return feedbackValues;
}
function getFeedbackValuesByRoundNumber(
  application: any,
  feedbackHeaders: string[],
): any[] {
  // console.log({application,feedbackHeaders})
  const feedbackValues: any[] = [];
  const feedbacks = application.Feedbacks;
  const feedbackMap = new Map<string, any>();

  // Map feedbacks by roundName
  feedbacks.forEach((feedback: any) => {
    feedbackMap.set(feedback.dataValues.roundNumber, feedback.dataValues);
  });

  // Populate feedback values array with undefined if feedback is not present for a round
  feedbackHeaders.forEach((header) => {
    const feedback = feedbackMap.get(header);
    if (feedback) {
      feedbackValues.push(STATUS_VIEW[feedback.feedbackStatus]); // Put feedbackStatus under roundName
    } else {
      feedbackValues.push(undefined);
    }
  });

  return feedbackValues;
}
export async function createRequisitionExcelSheet(requisitions: any[]) {
  try {
    requisitions.sort(
      (a, b) => a.dataValues.requisitionID - b.dataValues.requisitionID,
    );
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Requisitions');
    let maxRounds = 0;
    requisitions.forEach((requisition) => {
      if (requisition.dataValues.interviewRounds.length > maxRounds) {
        maxRounds = requisition.dataValues.interviewRounds.length;
      }
    });

    // Define headers for requisition data
    const row1Values = [
      'RequisitionID',
      'Designation',
      'Requisition Status',
      'Creation date',
      'Active days',
      'No of applications',
      'Number of screen-selected',
      'No of interview rounds',
    ];
    for (let i = 1; i <= maxRounds; i++) {
      row1Values.push(`Round ${i} cleared`);
    }
    row1Values.push('Offered', 'Join status');
    ws.getRow(1).values = row1Values;

    ws.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'D3D3D3' },
    };

    // Adjust column widths
    const allColumns = row1Values;
    allColumns.forEach((col, index) => {
      if (col === 'Designation') {
        ws.getColumn(index + 1).width = 40;
      } else {
        ws.getColumn(index + 1).width = col.length + 5;
      }
    });
    ws.views = [
      {
        state: 'frozen',
        xSplit: 0,
        ySplit: 1,
        topLeftCell: 'A2',
      },
    ];
    // Iterate through each requisition
    requisitions.forEach(async (requisition, rowIndex) => {
      const {
        requisitionID,
        designation,
        requisitionStatus,
        createdAt,
        numberOfApplications,
        noOfSelected,
        interviewRounds,
        applicationData,
        offered,
      } = requisition.dataValues;
      const days = getDaysDifference(createdAt);
      const roundNumber = interviewRounds.length;
      const lowerRequisitionStatus = requisitionStatus.toLowerCase();
      const rowData = [
        requisitionID,
        designation,
        lowerRequisitionStatus,
        createdAt,
        days,
        numberOfApplications,
        noOfSelected,
        roundNumber,
      ];

      // Fill in interview round data dynamically
      for (let i = 1; i <= maxRounds; i++) {
        if (i <= roundNumber) {
          let selectedApplicationsCount = 0;
          applicationData.forEach((application: any) => {
            if (application.applicationStatus === `L${i}-SELECTED`) {
              selectedApplicationsCount++;
            }
          });
          rowData.push(selectedApplicationsCount);
        } else rowData.push('N/A');
      }
      let joinStatus = 'No';
      applicationData.forEach((application: any) => {
        if (application.applicationStatus === applicationStatus.JOINED)
          joinStatus = 'yes';
      });
      rowData.push(offered, joinStatus);

      ws.addRow(rowData);
    });

    // Save the workbook to a buffer
    const buffer = await wb.xlsx.writeBuffer();
    return buffer;
  } catch (err) {
    return {
      success: false,
      data: null,
      message: 'Error while generating requisition report',
    };
  }
}

// export async function createExcelSheetForSummaryReport(requisitions: any[]) {
//   try {
//     requisitions.sort(
//       (a, b) => a.dataValues.requisitionID - b.dataValues.requisitionID,
//     );
//     console.log({requisitions:JSON.parse(JSON.stringify(requisitions))})
//     const wb = new ExcelJS.Workbook();
//     const ws = wb.addWorksheet('Requisitions');
//     let maxRounds = 0;
//     requisitions.forEach((requisition) => {
//       if (requisition.dataValues.interviewRounds.length > maxRounds) {
//         maxRounds = requisition.dataValues.interviewRounds.length;
//       }
//     });

//     // Define headers for requisition data
//     const row1Values = [
//       'RequisitionID',
//       'Designation',
//       'Requisition Status',
//       'Creation date',
//       'Active days',
//       'No of applications',
//       'No of interview rounds',
//       'Number of screening in progress',
//       'Number of screen-selected',
//     ];
//     for (let i = 1; i <= maxRounds; i++) {
//       row1Values.push(`Round ${i} Scheduled`,`Round ${i} Selected`,`Round ${i} Rejected`);
//     }
//     row1Values.push('Offered', 'Joined');
//     ws.getRow(1).values = row1Values;

//     ws.getRow(1).fill = {
//       type: 'pattern',
//       pattern: 'solid',
//       fgColor: { argb: 'D3D3D3' },
//     };

//     // Adjust column widths
//     const allColumns = row1Values;
//     allColumns.forEach((col, index) => {
//       if (col === 'Designation') {
//         ws.getColumn(index + 1).width = 40;
//       } else {
//         ws.getColumn(index + 1).width = col.length + 5;
//       }
//     });
//     ws.views = [
//       {
//         state: 'frozen',
//         xSplit: 0,
//         ySplit: 1,
//         topLeftCell: 'A2',
//       },
//     ];
//     // Iterate through each requisition
//     requisitions.forEach(async (requisition, rowIndex) => {
//       const {
//         requisitionID,
//         designation,
//         requisitionStatus,
//         createdAt,
//         numberOfApplications,
//         noOfSelected,
//         interviewRounds,
//         applicationData,
//         offered,
//       } = requisition.dataValues;
//       const allStatus=requisition.dataValues.status;
//       console.log({allStatus})
//       const days = getDaysDifference(createdAt);
//       const roundNumber = interviewRounds.length;
//       const lowerRequisitionStatus = requisitionStatus.toLowerCase();
//       const rowData = [
//         requisitionID,
//         designation,
//         lowerRequisitionStatus,
//         createdAt,
//         days,
//         numberOfApplications,
//         roundNumber,
//         noOfSelected,
//       ];

//       // Fill in interview round data dynamically
//       for (let i = 1; i <= maxRounds; i++) {
//         if (i <= roundNumber) {
//           let selectedApplicationsCount = 0;
//           applicationData.forEach((application: any) => {
//             if (application.applicationStatus === `L${i}-SELECTED`) {
//               selectedApplicationsCount++;
//             }
//           });
//           rowData.push(selectedApplicationsCount);
//         } else rowData.push('N/A');
//       }
//       let joinStatus = 'No';
//       applicationData.forEach((application: any) => {
//         if (application.applicationStatus === applicationStatus.JOINED)
//           joinStatus = 'yes';
//       });
//       rowData.push(offered, joinStatus);

//       ws.addRow(rowData);
//     });

//     // Save the workbook to a buffer
//     const buffer = await wb.xlsx.writeBuffer();
//     return buffer;
//   } catch (err) {
//     return {
//       success: false,
//       data: null,
//       message: 'Error while generating requisition report',
//     };
//   }
// }
export async function createExcelSheetForSummaryReport(
  requisitions: IRequisition[],
) {
  try {
    requisitions.sort(
      (a: IRequisition, b: IRequisition) =>
        b.dataValues.requisitionID - a.dataValues.requisitionID,
    );
    // console.log({ requisitions: JSON.parse(JSON.stringify(requisitions)) });
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Requisitions');
    let maxRounds = 0;
    requisitions.forEach((requisition: any) => {
      if (requisition.dataValues.interviewRounds.length > maxRounds) {
        maxRounds = requisition.dataValues.interviewRounds.length;
      }
    });

    // Define headers for requisition data
    const row1Values = [
      'RQ-ID',
      'Title',
      'Designation',
      'Client',
      'Project',
      'RQ-Status',
      'Created At',
      'Age(in days)',
      'Business Unit',
      'HR Recruiters',
      'Created By',
      'Applications',
      'Rounds',
      'Total candidates to join',
      'Screening pending',
      'Screen selected',
      'Screen rejected',
      'Screen hold',
    ];
    for (let i = 1; i <= 8; i++) {
      row1Values.push(
        `L${i} Yet to be scheduled`,
        `L${i} Scheduled`,
        `L${i} Selected`,
        `L${i} Rejected`,
      );
    }
    row1Values.push(
      'Technical hold',
      'Offer-Discussion',
      'Offered',
      'BU-Rejected',
      'Offer-Declined',
      'Joined',
      'Candidate Drop',
      'Absconded',
      'Moved',
      // 'Cancelled',
    );
    ws.getRow(1).values = row1Values;

    ws.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'D3D3D3' },
    };

    // Adjust column widths
    const allColumns = row1Values;
    allColumns.forEach((col, index) => {
      if (col === 'Designation') {
        ws.getColumn(index + 1).width = 40;
      } else {
        ws.getColumn(index + 1).width = col.length + 5;
      }
    });
    ws.views = [
      {
        state: 'frozen',
        xSplit: 0,
        ySplit: 1,
        topLeftCell: 'A2',
      },
    ];

    // Iterate through each requisition
    for (const requisition of requisitions) {
      const {
        requisitionID,
        title,
        designation,
        client,
        project,
        requisitionStatus,
        createdAt,
        totalNumberOfApplications,
        interviewRounds,
        totalToJoin,
        createdBy,
        businessUnit,
        hrRecruiters,
        status: allStatus,
      } = requisition.dataValues;
      // console.log({ allStatus });
      const stringifiedHrRecruiters = Array.isArray(hrRecruiters)
        ? hrRecruiters.join(',')
        : 'N/A';
      // console.log({ stringifiedHrRecruiters });
      const days = getDaysDifference(createdAt);
      const roundNumber = interviewRounds.length;
      const lowerRequisitionStatus = requisitionStatus.toLowerCase();
      const rowData = [
        requisitionID,
        title,
        designation,
        client,
        project,
        lowerRequisitionStatus,
        new Date(createdAt),
        days,
        businessUnit,
        stringifiedHrRecruiters,
        createdBy,
        totalNumberOfApplications,
        roundNumber,
        totalToJoin,
        allStatus[applicationStatus.SCREENING] || 0,
        allStatus[applicationStatus.SCREEN_SELECT] || 0,
        allStatus[applicationStatus.SCREEN_REJECT] || 0,
        allStatus[applicationStatus.SCREEN_HOLD] || 0,
      ];

      // Fill in interview round data dynamically
      for (let i = 1; i <= 8; i++) {
        rowData.push(
          allStatus[`B${(i - 1) * 4 + 1}.L${i}-YTS`] || 0,
          allStatus[`B${(i - 1) * 4 + 2}.L${i}-SCHEDULED`] || 0,
          allStatus[`B${(i - 1) * 4 + 3}.L${i}-REJECT`] || 0,
          allStatus[`B${(i - 1) * 4 + 4}.L${i}-SELECT`] || 0,
        );
      }
      const technicalHold = allStatus[applicationStatus.TECHNICAL_HOLD] ?? 0;
      const offerDiscussion =
        allStatus[applicationStatus.OFFER_DISCUSSION] ?? 0;
      const offeredStatus = allStatus[applicationStatus.OFFERED] ?? 0;
      const buReject = allStatus[applicationStatus.BU_REJECT] ?? 0;
      const offerDeclined = allStatus[applicationStatus.OFFER_DECLINED] ?? 0;
      const joinStatus = allStatus[applicationStatus.JOINED] ?? 0;
      const candidateDrop = allStatus[applicationStatus.CANDIDATE_DROP] ?? 0;
      const absconded = allStatus[applicationStatus.ABSCONDED] ?? 0;
      const moved = allStatus[applicationStatus.MOVED] ?? 0;
      // const cancelled = allStatus[applicationStatus.CANCELLED] ?? 0;

      rowData.push(
        technicalHold,
        offerDiscussion,
        offeredStatus,
        buReject,
        offerDeclined,
        joinStatus,
        candidateDrop,
        absconded,
        moved,
        // cancelled,
      );
      // console.log({row1Values,rowData})
      ws.addRow(rowData);
    }

    // Save the workbook to a buffer
    const buffer = await wb.xlsx.writeBuffer();
    return buffer;
  } catch (err) {
    return {
      success: false,
      data: null,
      message: 'Error while generating requisition report',
    };
  }
}
export function getDaysDifference(createdAt: any) {
  const createdAtDate = new Date(createdAt);
  const currentDate = new Date();
  const timeDifference = currentDate.getTime() - createdAtDate.getTime();
  const daysDifference = Math.floor(timeDifference / (1000 * 60 * 60 * 24));

  return daysDifference;
}

export const capitalizeFirstLetter = (sentence: string) =>
  sentence.replace(/\b\w/g, (c) => c.toUpperCase());

export function getPanelistName(email: string) {
  if (!email) {
    return '--';
  }
  const [first, last] = email.split('@');
  return first.includes('.')
    ? capitalizeFirstLetter(first.split('.').join(' '))
    : capitalizeFirstLetter(first);
}

export function getNameFromEmail(email: string) {
  if (!email) {
    return '--';
  }
  const [first, last] = email.split('@');
  return first.includes('.')
    ? capitalizeFirstLetter(first.split('.').join(' '))
    : capitalizeFirstLetter(first);
}

export function getFormattedDateForMail(date: string) {
  return new Date(date).toLocaleString(undefined, {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 *
 * @param {string} sentence
 * @returns {boolean}
 */
export const areAllLettersCapital = (sentence: string): boolean => {
  return /^[A-Z\s]*$/.test(sentence);
};

/**
 * Function used for projection
 * @param {string[]|null|string} attributes
 * @param {Record<string,string>} safeFetchAllowedAttributes
 * @returns {string[]}
 */
export const getResourceProjectionAttributes = (
  attributes: string[] | null | string,
  safeFetchAllowedAttributes: Record<string, string>,
): string[] => {
  if (Array.isArray(attributes)) {
    return attributes;
  } else if (attributes) {
    return [attributes];
  } else {
    return Object.keys(safeFetchAllowedAttributes);
  }
};
export const getRequisitionProjectionAttributes = (
  attributes: string[] | null | string,
  safeFetchAllowedAttributes: Record<string, string>,
): string[] => {
  if (Array.isArray(attributes)) {
    return attributes;
  } else if (attributes && attributes !== 'requisitionID') {
    return [attributes, 'requisitionID'];
  } else if (attributes) {
    return [attributes];
  } else {
    return Object.keys(safeFetchAllowedAttributes);
  }
};

export const getResourceProjectionAttributesAccordingToRole = (
  resourceAttributes: Record<string, string[]>,
  attributes: string[] | null | string,
  userRole: string,
) => {
  // console.log({attributes,userRole});

  if (userRole in resourceAttributes) {
    const maxAttributes = resourceAttributes[userRole];

    if (Array.isArray(attributes)) {
      // Return only the requested attributes that are allowed for the user's role
      return attributes.filter((attr) => maxAttributes.includes(attr));
    } else if (attributes) {
      // Return the single attribute if it is allowed for the user's role
      return maxAttributes.includes(attributes) ? [attributes] : [];
    } else {
      // Return all allowed attributes for the user's role
      return maxAttributes;
    }
  } else {
    // Return an empty array if the user role is not recognized
    return [];
  }
};

export const convertToArray = (value: string[] | string) => {
  if (Array.isArray(value)) {
    return value;
  } else if (value) {
    return [value];
  }
};

const findDesignationByID = (
  requisitionDetails: any,
  requisitionID: number,
) => {
  for (let i = 0; i < requisitionDetails.length; i++) {
    if (requisitionDetails[i].requisitionID === requisitionID) {
      return (
        requisitionDetails[i].requisitionID +
        '-' +
        requisitionDetails[i].designation +
        '(' +
        requisitionDetails[i].minExperience +
        '-' +
        requisitionDetails[i].maxExperience +
        ' years' +
        ')'
      );
    }
  }
  return '--';
};
const findClientByRequisitionID = (
  requisitionDetails: any[],
  requisitionID: number,
) => {
  for (let i = 0; i < requisitionDetails.length; i++) {
    if (requisitionDetails[i].requisitionID === requisitionID) {
      return requisitionDetails[i].client ?? '--';
    }
  }
  return '--';
};
const findBusinessUnitByID = (
  requisitionDetails: any[],
  requisitionID: number,
) => {
  for (let i = 0; i < requisitionDetails.length; i++) {
    if (requisitionDetails[i].requisitionID === requisitionID) {
      return requisitionDetails[i].businessUnit ?? '--';
    }
  }
  return '--';
};
const findTitleByRequisitionID = (
  requisitionDetails: any[],
  requisitionID: number,
) => {
  for (let i = 0; i < requisitionDetails.length; i++) {
    if (requisitionDetails[i].requisitionID === requisitionID) {
      return requisitionDetails[i].title ?? '--';
    }
  }
  return '--';
};
const findProjectByRequisitionID = (
  requisitionDetails: any[],
  requisitionID: number,
) => {
  for (let i = 0; i < requisitionDetails.length; i++) {
    if (requisitionDetails[i].requisitionID === requisitionID) {
      return requisitionDetails[i].project ?? '--';
    }
  }
  return '--';
};

export function getFormattedDateForSupportMail(date: string) {
  return new Date(date).toLocaleString(undefined, {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: true, // Use 12-hour format
  });
}

export function getFormattedDate(date: string) {
  return new Date(date).toLocaleString(undefined, {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
export function getFormattedDateForReports(date: string) {
  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  };

  // Get the date string in the format of '11/08/2024' by using the 'en-GB' locale
  const formattedDate = new Date(date).toLocaleDateString('en-GB', options);

  // Replace slashes with dashes to get '11-08-2024'
  return formattedDate.replace(/\//g, '-');
}

export function convertToLocalTimeStamp(isoString: any) {
  const utcDate = new Date(isoString);
  const IST_OFFSET = 5.5 * 60 * 60 * 1000; // Offset in milliseconds
  const istDate = new Date(utcDate.getTime() - IST_OFFSET);
  return istDate;
}

export function getTokenFromHeader(authHeader: string) {
  try {
    const tokenParts = authHeader.split(' ');
    if (
      tokenParts.length !== 2 ||
      tokenParts[0] !== 'Bearer' ||
      tokenParts[1].length === 0
    ) {
      return '';
    } else {
      return tokenParts[1];
    }
  } catch (error) {
    return '';
  }
}

export function getStatusNumberFromRoundNumber(
  roundNumber: number,
  status: 'SELECT' | 'REJECT' | 'SCHEDULED' | 'YTS',
): number | null {
  if (status === 'YTS') return 4 * (roundNumber - 1) + 1;
  else if (status === 'SCHEDULED') return 4 * (roundNumber - 1) + 2;
  else if (status === 'REJECT') return 4 * (roundNumber - 1) + 3;
  else if (status === 'SELECT') return 4 * (roundNumber - 1) + 4;
  else return null;
}

export function generateErrorMessageObject({
  message = '',
  code = '',
  data = null,
  status = 500,
}: {
  message: string;
  code: string;
  data?: any;
  status?: number;
}) {
  return {
    success: false,
    message,
    data,
    code,
    status,
  };
}

export function generateSuccessMessageObject({
  message = '',
  data = null,
}: {
  message: string;
  data: any;
}) {
  return {
    success: true,
    message,
    data,
  };
}
export function movedTo(requisitionID: number) {
  return `Moved to RQ-${requisitionID}`;
}

export function movedFrom(requisitionID: number) {
  return `Moved from RQ-${requisitionID}`;
}
