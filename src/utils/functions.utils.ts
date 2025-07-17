//functions
import * as crypto from 'crypto';
import ExcelJS from 'exceljs';
import { envConfiguration } from '../configs/env.config';
import { IRequisition } from '../database/models/Requisition.models';
import {
  applicationStatus,
  FEEDBACK_STATUS_MAPPER_FOR_REPORT,
  frontendURL,
  roles,
  SECTIONS,
  STATUS_VIEW,
} from './constants.utils';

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
        ${envConfiguration.FRONTEND_VERSION === envConfiguration.NEW_FRONTEND_VERSION ? `<p>Please click < a href = "https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisition/${response.requisitionID}" > here < /a> to approve/reject.</p>` : `<p>Please click <a href="https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisitionDetails/${response.requisitionID}">here</a> to see full details.</p>`}
         
         <p>-- XceedHire</p>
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
${envConfiguration.FRONTEND_VERSION === envConfiguration.NEW_FRONTEND_VERSION ? `<p>Please click < a href = "https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisition/${response.requisitionID}" > here < /a> to see full details.</p >` : `<p>Please click <a href="https://${frontendURL[envConfiguration.ENVIRONMENT]}/requisitionDetails/${response.requisitionID}">here</a> to see full details.</p>`}
<p>-- XceedHire</p>        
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

export async function createExcelSheetForRequisitionIDs(
  applicationsOfRequisitions: any[],
  requisitionDetails: string[],
) {
  try {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Applications');

    // Define headers for application data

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
    const updatedFeedbackHeaders = feedbackHeadersToShow.flatMap((str) => [
      str + ' Status',
      str + ' Scheduled date',
      str + ' Panelists',
    ]);

    const row1Values = [
      'Requisition ID',
      'Requisition Status',
      'Business Unit',
      'Vertical',
      'Title',
      'Requisition Location',
      'Created By',
      'Owned By',
      'Added On',
      'Client',
      'Project',
      'Candidate ID',
      'ApplicationID',
      'Name',
      'Email',
      'Phone',
      'Application Status',
      'Offer Status',
      'Skills',
      'Tags',
      'Current Company',
      'Current CTC',
      'Expected CTC',
      'Current Location',
      'Preferred Location',
      'Notice Period',
      'Experience',
      'Relevant Experience',
      'Date of joining',
      'Joining Location',
      ...updatedFeedbackHeaders,
    ];
    const allColumns = row1Values;
    allColumns.forEach((col, index) => {
      if (col === 'Name' || 'Phone')
        ws.getColumn(index + 1).width = col.length + 10;
      else if (col === 'Interview Rounds' || 'Email' || 'Skills' || 'Tags')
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
      if (requisition.length > 0) {
        const feedbackHeaders = getFeedbackHeadersByRoundNumber(requisition);

        requisition.forEach((application: any, rowIndex: any) => {
          const {
            applicationID,
            name,
            applicationStatus: applicationStatusToView,
            offerStatus,
            candidateID,
            email,
            phone,
            skills,
            tags,
            currentCTC,
            expectedCTC,
            currentLocation,
            preferredLocation,
            noticePeriod,
            experience,
            requisitionID,
            createdBy,
            owner,
            createdAt,
            countryCode = '',
            dateOfJoining,
            joiningLocation,
            relevantExperience,
            currentCompany,
            isTechnicalHold,
          } = application;
          const feedbackValues = getFeedbackValuesByRoundNumber(
            application,
            feedbackHeaders,
          );
          const {
            designation,
            requisitionStatus,
            client,
            businessUnit,
            title,
            vertical,
            project,
            location,
          } = findRequisitionDetailsByID(requisitionDetails, requisitionID);
          const stringifiedLocation = Array.isArray(location)
            ? location.join(', ')
            : 'N/A';
          ws.addRow([
            designation,
            requisitionStatusMapper[requisitionStatus] ?? '--',
            businessUnit,
            vertical,
            title,
            stringifiedLocation,
            createdBy,
            owner ?? '--',
            new Date(createdAt),
            client,
            project,
            candidateID,
            applicationID,
            name,
            email ?? '--',
            phone ? (countryCode + '-' || '') + phone : '--',
            isTechnicalHold
              ? applicationStatus.TECHNICAL_HOLD
              : applicationStatusToView,
            offerStatus
              ? applicationStatusToView === applicationStatus.OFFERED &&
                !isTechnicalHold
                ? OFFER_STATUS_CLASS[offerStatus]
                : '--'
              : '--',
            skills.join(', '),
            tags.length > 0 ? tags.join(', ') : '--',
            currentCompany ?? '--',
            currentCTC ?? '--',
            expectedCTC ?? '--',
            currentLocation ?? '--',
            preferredLocation ?? '--',
            noticePeriod === null || noticePeriod === ''
              ? '--'
              : Number(noticePeriod),
            experience ?? '--',
            relevantExperience ?? '--',
            dateOfJoining === null || dateOfJoining === ''
              ? '--'
              : applicationStatusToView !== applicationStatus.ABSCONDED
                ? new Date(dateOfJoining)
                : '--',
            joiningLocation
              ? applicationStatusToView !== applicationStatus.ABSCONDED
                ? joiningLocation
                : '--'
              : '--',
            ...feedbackValues,
          ]);
        });
      }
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

export async function createExcelSheetForRequisitionIDsV2(applications: any[]) {
  try {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Applications');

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
    const updatedFeedbackHeaders = feedbackHeadersToShow.flatMap((str) => [
      `${str} Status`,
      `${str} Scheduled date`,
      `${str} Panelists`,
    ]);

    const row1Values = [
      'Requisition ID',
      'Requisition Status',
      'Business Unit',
      'Vertical',
      'Title',
      'Requisition Location',
      'Created By',
      'Owned By',
      'Added On',
      'Client',
      'Project',
      'Candidate ID',
      'ApplicationID',
      'Name',
      'Email',
      'Phone',
      'Application Status',
      'Offer Status',
      'Skills',
      'Tags',
      'Current Company',
      'Current CTC',
      'Expected CTC',
      'Current Location',
      'Preferred Location',
      'Notice Period',
      'Experience',
      'Relevant Experience',
      'Date of joining',
      'Joining Location',
      ...updatedFeedbackHeaders,
    ];

    row1Values.forEach((col, index) => {
      if (['Name', 'Phone'].includes(col)) {
        ws.getColumn(index + 1).width = col.length + 10;
      } else if (
        ['Interview Rounds', 'Email', 'Skills', 'Tags'].includes(col)
      ) {
        ws.getColumn(index + 1).width = col.length + 20;
      } else {
        ws.getColumn(index + 1).width = col.length;
      }
    });

    const headerRow = ws.addRow(row1Values);
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'D3D3D3' }, // Light Grey
    };

    const feedbackHeaders = getFeedbackHeadersByRoundNumber(applications);

    applications.forEach((application: any) => {
      const {
        applicationID,
        name,
        applicationStatus: applicationStatusToView,
        offerStatus,
        candidateID,
        email,
        phone,
        skills,
        tags,
        currentCTC,
        expectedCTC,
        currentLocation,
        preferredLocation,
        noticePeriod,
        experience,
        requisitionID,
        createdBy,
        owner,
        createdAt,
        countryCode = '',
        dateOfJoining,
        joiningLocation,
        relevantExperience,
        currentCompany,
        isTechnicalHold,
        Requisition: requisitionDetails,
      } = application;

      // Sort feedbacks by roundNumber
      if (Array.isArray(application.Feedbacks)) {
        application.Feedbacks.sort(
          (a: any, b: any) => (a.roundNumber ?? 0) - (b.roundNumber ?? 0),
        );
      }
      const feedbackValues = getFeedbackValuesByRoundNumberV2(
        application,
        feedbackHeaders,
      );

      const {
        designation,
        requisitionStatus,
        client,
        businessUnit,
        title,
        vertical,
        project,
        location,
      } = getRequisitionDetailsByID(requisitionDetails);

      const stringifiedLocation = Array.isArray(location)
        ? location.join(', ')
        : 'N/A';

      ws.addRow([
        designation,
        requisitionStatusMapper[requisitionStatus] ?? '--',
        businessUnit,
        vertical,
        title,
        stringifiedLocation,
        createdBy,
        owner ?? '--',
        new Date(createdAt),
        client,
        project,
        candidateID,
        applicationID,
        name,
        email ?? '--',
        phone ? (countryCode + '-' || '') + phone : '--',
        isTechnicalHold
          ? applicationStatus.TECHNICAL_HOLD
          : applicationStatusToView,
        offerStatus
          ? applicationStatusToView === applicationStatus.OFFERED &&
            !isTechnicalHold
            ? OFFER_STATUS_CLASS[offerStatus]
            : '--'
          : '--',
        skills?.join(', ') ?? '--',
        tags?.length > 0 ? tags.join(', ') : '--',
        currentCompany ?? '--',
        currentCTC ?? '--',
        expectedCTC ?? '--',
        currentLocation ?? '--',
        preferredLocation ?? '--',
        noticePeriod === null || noticePeriod === ''
          ? '--'
          : Number(noticePeriod),
        experience ?? '--',
        relevantExperience ?? '--',
        dateOfJoining && applicationStatusToView !== applicationStatus.ABSCONDED
          ? new Date(dateOfJoining)
          : '--',
        joiningLocation &&
        applicationStatusToView !== applicationStatus.ABSCONDED
          ? joiningLocation
          : '--',
        ...feedbackValues,
      ]);
    });

    const buffer = await wb.xlsx.writeBuffer();
    return buffer;
  } catch (err) {
    console.error('Excel generation error:', err);
    return {
      success: false,
      data: null,
      message: 'Error while generating report',
    };
  }
}

const OFFER_STATUS_CLASS: Record<number, string> = {
  1: 'Green',
  2: 'Yellow',
  3: 'Red',
};

function getFeedbackHeadersByRoundNumber(applications: any[]): number[] {
  const feedbackHeaders = new Set<number>();
  applications.forEach((application) => {
    application.Feedbacks.forEach((feedback: any) => {
      feedbackHeaders.add(feedback.roundNumber);
    });
  });
  return [...feedbackHeaders];
}

function getFeedbackValuesByRoundNumber(
  application: any,
  feedbackHeaders: number[],
): any[] {
  const feedbackValues: any[] = [];
  const feedbacks = application.Feedbacks;
  const interviews = application.Interviews;

  const feedbackMap = new Map<number, any>();
  const interviewMap = new Map<number, any>();

  feedbacks.forEach((feedback: any) => {
    feedbackMap.set(feedback.roundNumber, feedback.dataValues);
  });

  interviews.forEach((interview: any, index: number) => {
    const roundNumber = feedbackHeaders[index];
    interviewMap.set(roundNumber, interview);
  });

  feedbackHeaders.forEach((header) => {
    const feedback = feedbackMap.get(header);
    const interview = interviewMap.get(header);

    if (feedback || interview) {
      feedbackValues.push(
        feedback ? STATUS_VIEW[feedback.feedbackStatus] : undefined,
        interview ? new Date(interview.date) : undefined,
        interview ? interview.interviewers.join(', ') : undefined,
      );
    } else {
      feedbackValues.push(undefined, undefined, undefined);
    }
  });

  return feedbackValues;
}
function getFeedbackValuesByRoundNumberV2(
  application: any,
  feedbackHeaders: number[],
): any[] {
  const feedbackValues: any[] = [];

  const feedbacks = application.Feedbacks ?? [];
  const interviews = application.Interviews ?? [];

  const feedbackMap = new Map<number, any>();
  const interviewMap = new Map<number, any>();

  // Map feedbacks by round number
  feedbacks.forEach((feedback: any) => {
    const rn = Number(feedback.roundNumber);
    if (!isNaN(rn)) feedbackMap.set(rn, feedback);
  });

  // Sort and map interviews by round number
  interviews
    .filter((interview: any) => !isNaN(Number(interview.roundNumber)))
    .sort((a: any, b: any) => Number(a.roundNumber) - Number(b.roundNumber))
    .forEach((interview: any) => {
      const rn = Number(interview.roundNumber);
      interviewMap.set(rn, interview);
    });

  feedbackHeaders.forEach((roundNumber) => {
    const feedback = feedbackMap.get(roundNumber);
    const interview = interviewMap.get(roundNumber);

    feedbackValues.push(
      feedback?.feedbackStatus
        ? STATUS_VIEW[feedback.feedbackStatus]
        : undefined,
      interview?.date ? new Date(interview.date) : undefined,
      Array.isArray(interview?.interviewers)
        ? interview.interviewers.join(', ')
        : undefined,
    );
  });

  return feedbackValues;
}

export async function createExcelSheetForSummaryReport(
  requisitions: IRequisition[],
) {
  try {
    requisitions.sort(
      (a: IRequisition, b: IRequisition) =>
        b.dataValues.requisitionID - a.dataValues.requisitionID,
    );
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
      'Vertical',
      'HR Recruiters',
      'Requisition Location',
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
        vertical,
        hrRecruiters,
        location,
        status: allStatus,
      } = requisition.dataValues;
      const stringifiedHrRecruiters = Array.isArray(hrRecruiters)
        ? hrRecruiters.join(',')
        : 'N/A';
      const stringifiedLocations = Array.isArray(location)
        ? location.join(',')
        : 'N/A';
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
        vertical,
        stringifiedHrRecruiters,
        stringifiedLocations,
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
          allStatus[`B${(i - 1) * 4 + 4}.L${i}-SELECT`] || 0,
          allStatus[`B${(i - 1) * 4 + 3}.L${i}-REJECT`] || 0,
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
      );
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

const findRequisitionDetailsByID = (
  requisitionDetails: any[],
  requisitionID: number,
) => {
  const requisition = requisitionDetails.find(
    (req) => req.requisitionID === requisitionID,
  );

  if (!requisition) {
    return {
      designation: '--',
      requisitionStatus: '--',
      client: '--',
      businessUnit: '--',
      title: '--',
      vertical: '--',
      project: '--',
      location: '--',
    };
  }

  return {
    designation: `${requisition.requisitionID}-${requisition.designation} (${requisition.minExperience}-${requisition.maxExperience} years)`,
    requisitionStatus: requisition.requisitionStatus ?? '--',
    client: requisition.client ?? '--',
    businessUnit: requisition.businessUnit ?? '--',
    title: requisition.title ?? '--',
    vertical: requisition.vertical ?? '--',
    project: requisition.project ?? '--',
    location: requisition.location ?? '--',
  };
};

const getRequisitionDetailsByID = (requisition: Record<string, any>) => {
  return {
    designation: `${requisition.requisitionID}-${requisition.designation} (${requisition.minExperience}-${requisition.maxExperience} years)`,
    requisitionStatus: requisition.requisitionStatus ?? '--',
    client: requisition.client ?? '--',
    businessUnit: requisition.businessUnit ?? '--',
    title: requisition.title ?? '--',
    vertical: requisition.vertical ?? '--',
    project: requisition.project ?? '--',
    location: requisition.location ?? '--',
  };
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

export function restructureSearchQuery(
  requisitions: Record<string, any>[],
  candidates: Record<string, any>[],
  users: Record<string, any>[],
  role: string,
) {
  const responseArray: Record<string, any>[] = [];
  requisitions.forEach((requisition) => {
    responseArray.push({
      url: `/requisition/${requisition.requisitionID}`,
      requisitionID: requisition?.requisitionID ?? '',
      title: requisition?.title ?? '',
      band: requisition?.band ?? '',
      grade: requisition?.grade ?? '',
      designation: requisition?.designation ?? '',
      businessUnit: requisition?.businessUnit ?? '',
      requisitionStatus: requisition?.requisitionStatus ?? '',
      section: SECTIONS.REQUISITION,
    });
  });
  candidates.forEach((candidate) => {
    responseArray.push({
      url: `/candidate/${candidate.candidateID}`,
      candidateID: candidate?.candidateID ?? '',
      name: candidate?.name ?? '',
      email: candidate?.email ?? '',
      phone: candidate?.phone ?? '',
      currentApplicationStatus: candidate?.currentApplicationStatus ?? '',
      candidateStatus: candidate?.candidateStatus ?? '',
      offerStatus: candidate?.offerStatus ?? '',
      owner: candidate?.owner ?? '',
      createdBy: candidate?.createdBy ?? '',
      isTechnicalHold: candidate?.isTechnicalHold ?? false,
      updatedAt: candidate?.updatedAt ?? '',
      section: SECTIONS.CANDIDATE,
    });
  });
  users.forEach((user) => {
    responseArray.push({
      url: `/home?active=3`,
      name: user?.name ?? '',
      email: user?.email ?? '',
      section: SECTIONS.USER,
    });
  });

  return responseArray;
}

export function getOfferNumber(
  requisitionID: number | string,
  applicationID: number | string,
) {
  const formattedRequisitionID = requisitionID ? `RQ-${requisitionID}` : '';
  const formattedApplicationID = applicationID ? `-AP-${applicationID}` : '';

  return formattedRequisitionID + formattedApplicationID;
}

const requisitionStatusMapper: Record<string, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  ACTIVE: 'Active',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  PAUSED: 'Paused',
};

export function generateTextForFeedbackReport(feedbackDetails: any) {
  try {
    return `
Interview Feedback:
--------------------
Interview ID: ${feedbackDetails.interviewID}
Round Name: ${feedbackDetails.roundName}
Round Number: ${feedbackDetails.roundNumber}
Interviewee Name: ${feedbackDetails.Application.name}
Interviewer Email: ${feedbackDetails.submittedBy}

Questions & Answers:
${
  (feedbackDetails?.feedbacks ?? [])
    .map(
      (q: { question: string; answer: string }, index: number) =>
        `${index + 1}. Question: ${q.question}\n   Answer: ${q.answer}`,
    )
    .join('\n') || '-'
}

Skills Rating:
${Object.entries(feedbackDetails?.skillScores ?? {})
  .map(([skillName, rating]) => `${skillName}: ${rating}`)
  .join(', ')}

Overall Remarks: ${feedbackDetails.overallRemarks}

Feedback Status: ${FEEDBACK_STATUS_MAPPER_FOR_REPORT?.[feedbackDetails?.feedbackStatus ?? '']}`;
  } catch (err) {
    return '';
  }
}

export const generateOtp = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export async function createExcelFromFeedbacks(
  feedbacks: any[],
  businessUnit: string,
) {
  try {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(businessUnit + ' Feedbacks');

    const headers = [
      'Business Unit',
      'Requisition ID',
      'Submitted By',
      'Submitted On',
      'Feedback Status',
      'Application ID',
      'Round Name',
      'Round Number',
      'Candidate Name',
      'Candidate ID',
      'Application Status',
      'Owner',
    ];

    // Add header row
    const headerRow = ws.addRow(headers);

    // Style the header row
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0070C0' }, // Blue fill
      };
      cell.font = {
        bold: true,
        color: { argb: 'FFFFFFFF' }, // White text
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    // Freeze header row
    ws.views = [{ state: 'frozen', ySplit: 1 }];

    // Add feedback data
    feedbacks.forEach((entry) => {
      const row = [
        entry.businessUnit,
        entry.requisitionID,
        entry.submittedBy,
        new Date(entry.updatedAt).toISOString().split('T')[0],
        entry.feedbackStatus,
        entry.applicationID,
        entry.roundName,
        entry.roundNumber,
        entry.name,
        entry.candidateID,
        entry.applicationStatus,
        entry.owner,
      ];
      ws.addRow(row);
    });

    // Auto-resize columns based on content
    ws.columns.forEach((col) => {
      let maxLength = 10;
      col.eachCell?.((cell) => {
        const cellValue = cell.value?.toString() || '';
        maxLength = Math.max(maxLength, cellValue.length);
      });
      col.width = maxLength + 2;
    });

    const buffer = await wb.xlsx.writeBuffer();
    return buffer;
  } catch (err) {
    console.error('Excel generation failed:', err);
    return null;
  }
}
