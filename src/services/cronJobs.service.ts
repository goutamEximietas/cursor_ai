import * as cron from 'node-cron';
import { envConfiguration } from '../configs/env.config';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import { FeedbackAttributes } from '../database/models/Feedback.models';
import { IRequisition } from '../database/models/Requisition.models';
import logger from '../logger';
import {
  ADMIN_USER_EMAIL,
  requisitionStatus,
  roles,
} from '../utils/constants.utils';
import {
  convertToArray,
  isCurrentDateLesserThanGivenDate,
} from '../utils/functions.utils';
import { getReminderMailForPendingTaskTemplate } from '../utils/mailTemplates';
import {
  getAllTokens,
  replaceDetailsAfterCronJob,
} from '../utils/revokedTokens.utils';
import { sendEmail } from '../utils/sendMail.utils';
import ApplicationService from './Application.service';
import InterviewService from './Interview.service';
import RequisitionService from './Requisition.service';
import UserService from './User.service';
import ReportService from './Report.service';
import { createPresignedUrlForActiveReqsBackup } from '../utils/aws.utils';
import axios from 'axios';
import { globalDetails } from '../utils/globalDetails.utils';

export function removeExpiredTokens() {
  try {
    const tokens = getAllTokens();
    const tokensToBeDeleted = [];
    const currentTimeStamp = Date.now();
    const twoDaysInMilliseconds = 2 * 24 * 60 * 60 * 1000; // 2 days in milliseconds

    for (let [key, value] of tokens) {
      const difference = currentTimeStamp - value;
      if (difference > twoDaysInMilliseconds) {
        tokensToBeDeleted.push(key);
      }
    }
    tokensToBeDeleted.forEach((token) => {
      tokens.delete(token);
    });
    replaceDetailsAfterCronJob(tokens);
  } catch (err) {
    console.log('Error while running corn job', err);
  }
}

export function clearExpiredToken() {
  const envToCronTimeMapper: Record<string, string> = {
    development: '30 20 * * *',
    production: '30 3 * * *',
    staging: '30 20 * * *',
  };
  const environment = envConfiguration?.ENVIRONMENT ?? 'development';
  cron
    .schedule(envToCronTimeMapper[environment], () => {
      console.log(
        `Remove expired access token cronjob executed in ${environment} server`,
      );
      removeExpiredTokens();
    })
    .start();
}
const requisitionService = new RequisitionService();
const interviewService = new InterviewService();
const applicationService = new ApplicationService();
const userService = new UserService();
const reportService = new ReportService();

async function getAllPendingRequisitions() {
  try {
    const allPendingRequisitions: IRequisition[] =
      await requisitionService.getAllPendingRequisitions();

    const businessUnits = allPendingRequisitions.map(
      (requisition) => requisition?.businessUnit ?? '',
    );
    const uniqueBusinessUnits = [...new Set(businessUnits)];

    const allBusinessUnitOwners =
      await requisitionService.getEmailAndNameOfBUOwners(uniqueBusinessUnits);
    // Create the object with email as key and array of requisitions as value
    const buOwnerRequisitionMapper: { [key: string]: IRequisition[] } = {};

    allPendingRequisitions.forEach((requisition) => {
      const buOwner = allBusinessUnitOwners.find(
        (businessUnit: IBusinessUnit) =>
          businessUnit.businessUnit === requisition.businessUnit,
      );

      if (
        buOwner &&
        Array.isArray(buOwner.email) &&
        buOwner.email.length !== 0
      ) {
        buOwner.email.forEach((email: string) => {
          if (!buOwnerRequisitionMapper[email]) {
            buOwnerRequisitionMapper[email] = [];
          }
          buOwnerRequisitionMapper[email].push(requisition);
        });
      }
    });

    return buOwnerRequisitionMapper;
  } catch (err) {
    logger.error(
      'Something went wrong in getting all pending requisitions',
      err,
    );
    return {};
  }
}

async function getAllActiveRequisitionReports() {
  try {
    const activeReqs = await requisitionService.getAllActiveReqs();
    let requisitionIDs = convertToArray(activeReqs);
    requisitionIDs = requisitionIDs?.sort((a, b) => parseInt(b) - parseInt(a));
    let excelBuffer;

    if (requisitionIDs) {
      excelBuffer = await reportService.getBulkReports(
        requisitionIDs,
        roles.ADMIN,
        ADMIN_USER_EMAIL,
      );
      const presingedUrlForFileUpload =
        await createPresignedUrlForActiveReqsBackup(2000);
      const uploadResponse = await axios.put(
        presingedUrlForFileUpload.data.preSignedUrl,
        excelBuffer,
        {
          headers: {
            'Content-Type':
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          },
        },
      );

      if (uploadResponse.status === 200) {
        logger.info('Reports file uploaded successfully to S3!');
      } else {
        logger.error('File upload failed with status:', uploadResponse.status);
      }
    } else {
      logger.error(
        'No active requisition found to run cronjob',
        'Not enough data to generate report',
      );
    }
  } catch (error) {
    logger.error('Something went wrong while generating bulk report', error);
  }
}
async function getAllUnscreenedApplications() {
  try {
    type Item = {
      requisitionID: number;
      applicationID: number;
      applicationStatus: string;
    };

    type RequisitionDetail = {
      requisitionID: number;
      hiringManager: string;
      screeners: string[];
    };

    // Fetch all unscreened applications
    const allUnscreenedApplications =
      await applicationService.getAllUnscreenedApplications();

    // Group applications by requisitionID
    const groupedData: Record<number, Item[]> =
      allUnscreenedApplications.reduce(
        (acc: Record<number, Item[]>, item: Item) => {
          if (!acc[item.requisitionID]) {
            acc[item.requisitionID] = [];
          }
          acc[item.requisitionID].push(item);
          return acc;
        },
        {},
      );

    // Fetch details of requisitions
    const requisitionIDs = Object.keys(groupedData).map((id) =>
      parseInt(id, 10),
    );
    const requisitionDetails: RequisitionDetail[] =
      await requisitionService.getRequisitionDetailsOfRequisitions(
        requisitionIDs,
      );

    // Map hiring managers and screeners to their applications
    const hiringManagerApplicationMapper: Record<string, Item[]> = {};

    requisitionDetails.forEach((requisitionDetail) => {
      const applications = groupedData[requisitionDetail.requisitionID] ?? [];
      if (applications.length > 0) {
        // Add hiring manager applications
        if (!hiringManagerApplicationMapper[requisitionDetail.hiringManager]) {
          hiringManagerApplicationMapper[requisitionDetail.hiringManager] = [];
        }
        hiringManagerApplicationMapper[requisitionDetail.hiringManager].push(
          ...applications,
        );
        // Add screener applications
        requisitionDetail.screeners.forEach((screener) => {
          if (!hiringManagerApplicationMapper[screener]) {
            hiringManagerApplicationMapper[screener] = [];
          }
          hiringManagerApplicationMapper[screener].push(...applications);
        });
      }
    });

    return hiringManagerApplicationMapper;
  } catch (err) {
    // Log error with context
    logger.error('Failed to get all unscreened applications', err);
    return {};
  }
}

async function getAllPendingFeedbacks() {
  try {
    type Item = {
      requisitionID: number;
      applicationID: number;
      interviewID: number;
      interviewers: string[];
      date: Date;
      Feedback: FeedbackAttributes;
    };
    type RequisitionDetail = {
      requisitionID: number;
      hiringManager: string;
      screeners: string[];
      requisitionStatus: string;
    };

    const pendingFeedbacks = await interviewService.getAllPendingFeedbacks();
    const groupedData: Record<number, Item[]> = pendingFeedbacks.reduce(
      (acc: Record<number, Item[]>, item: Item) => {
        if (!acc[item.requisitionID]) {
          acc[item.requisitionID] = [];
        }
        acc[item.requisitionID].push(item);
        return acc;
      },
      {},
    );

    const requisitionIDs = Object.keys(groupedData).map((id) =>
      parseInt(id, 10),
    );

    const interviewerFeedbackMap: Record<string, any> = {};
    const currentDate = new Date();
    const requisitionDetails: RequisitionDetail[] =
      await requisitionService.getRequisitionDetailsOfRequisitions(
        requisitionIDs,
      );

    // Process only once per requisition
    requisitionDetails.forEach((requisitionDetail) => {
      if (requisitionDetail.requisitionStatus === requisitionStatus.ACTIVE) {
        const feedbacks = groupedData[requisitionDetail.requisitionID] ?? [];
        if (feedbacks.length > 0) {
          feedbacks.forEach((pendingFeedback) => {
            const { interviewers, Feedback } = pendingFeedback;
            const givenDate = new Date(pendingFeedback.date);

            if (!isCurrentDateLesserThanGivenDate(currentDate, givenDate)) {
              interviewers.forEach((interviewer: string) => {
                if (!interviewerFeedbackMap[interviewer]) {
                  interviewerFeedbackMap[interviewer] = [];
                }

                interviewerFeedbackMap[interviewer].push({
                  date: pendingFeedback.date,
                  interviewID: pendingFeedback.interviewID,
                  feedbackStatus: Feedback.feedbackStatus,
                  feedbackID: Feedback.feedbackID,
                  applicationID: pendingFeedback.applicationID,
                });
              });
            }
          });
        }
      }
    });

    return interviewerFeedbackMap;
  } catch (err) {
    logger.error('Something went wrong in getting all pending feedbacks', err);
    return {};
  }
}

async function getAllRequisitionsWhereHrRecruiterIsNotAssigned() {
  try {
    const headHrRequisitionMap: Record<string, any> = {};

    const requisitions =
      await requisitionService.getAllRequisitionWhereRecruiterIsNotAssigned();

    const headHrDetails = await requisitionService.getUserDetails(
      roles.HEAD_HR,
    );
    headHrDetails?.forEach(
      (user: { email: string; name: string; role: string }) => {
        headHrRequisitionMap[user.email] = requisitions;
      },
    );
    return headHrRequisitionMap;
  } catch (err) {
    logger.error(
      'Something went wrong in getting all requisitions where recruiter is not assigned',
      err,
    );
    return {};
  }
}

async function sendPeriodicNotification() {
  try {
    const buOwnerRequisitionMapper = await getAllPendingRequisitions();
    const hiringManagerApplicationMapper = await getAllUnscreenedApplications();
    const interviewerFeedbackMapper = await getAllPendingFeedbacks();
    const headHrRequisitionMapper =
      await getAllRequisitionsWhereHrRecruiterIsNotAssigned();
    const emailMapper = [
      ...Object.keys(buOwnerRequisitionMapper),
      ...Object.keys(hiringManagerApplicationMapper),
      ...Object.keys(interviewerFeedbackMapper),
      ...Object.keys(headHrRequisitionMapper),
    ];
    const uniqueEmails = [...new Set(emailMapper)];
    let sendEmailObj: Record<string, any> = {};
    uniqueEmails.forEach(async (email: string) => {
      sendEmailObj[email] = {
        requisitions: buOwnerRequisitionMapper[email] || [],
        applications: hiringManagerApplicationMapper[email] || [],
        feedbacks: interviewerFeedbackMapper[email] || [],
        assignRecruiters: headHrRequisitionMapper[email] || [],
      };
      const data = JSON.parse(JSON.stringify(sendEmailObj[email]));
      const { role, name } = await userService.getRoleByEmail(email);
      const mailData = getReminderMailForPendingTaskTemplate(
        data,
        role as string,
        name as string,
      );
      sendEmail(email, `Action Required: Pending Items on XceedHire`, mailData);
    });

    //use this sendEmailObj to send emails to the users
  } catch (err) {
    logger.error('Something went wrong in creating periodic notification', err);
  }
}
export function sendEmailNotification() {
  const envToCronTimeMapper: Record<string, string> = {
    // development: '*/10 * * * * *', //every 10th second
    development: '0 9 * * *', //everyday at 9AM
    production: '0 9 * * *', //everyday at 9AM
    staging: '0 */1 * * *', //at every hour
  };
  const environment = envConfiguration?.ENVIRONMENT ?? 'development';
  if (envConfiguration?.IS_ALLOWED_TO_SEND_EMAIL) {
    cron.schedule(
      envToCronTimeMapper[environment],
      () => {
        sendPeriodicNotification();
        logger.info('Sent email notification for pending tasks');
      },
      {
        scheduled: true,
        timezone: 'Asia/Kolkata',
      },
    );
  }
}

export function uploadBackUpReportForApplicationsInRequisitions() {
  const envToCronTimeMapper: Record<string, string> = {
    development: '*/10 * * * * *', //every 10th second
    production: '0 6-23/3 * * *', //every 3 hour from 6am to midnight everyday
    staging: '0 6-23/3 * * *', //every 3 hour from 6am to midnight everyday
  };
  const environment = envConfiguration?.ENVIRONMENT ?? 'development';
  if (envConfiguration?.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME) {
    cron.schedule(
      envToCronTimeMapper[environment],
      () => {
        getAllActiveRequisitionReports();
        logger.info('Uploaded a backup report to S3!');
      },
      {
        scheduled: true,
        timezone: 'Asia/Kolkata',
      },
    );
  }
}

export async function getAllActiveUsersForEmailNotifications() {
  const envToCronTimeMapper: Record<string, string> = {
    development: '*/10 * * * * *', //every 10th second
    production: '*/30 * * * *', //every 30th minute
    staging: '*/1 * * * * *', //every 1th minute
  };

  const environment = envConfiguration?.ENVIRONMENT ?? 'development';
  if (envConfiguration?.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME) {
    let response = await userService.getAllActiveUsersForEmailNotifications();
    globalDetails.activeEmails = response;
    console.log({ activeEmails: globalDetails.activeEmails });
    logger.info({ activeEmails: globalDetails.activeEmails });
    cron.schedule(
      envToCronTimeMapper[environment],
      async () => {
        let response =
          await userService.getAllActiveUsersForEmailNotifications();
        globalDetails.activeEmails = response;
        console.log({ activeEmails: globalDetails.activeEmails });
        logger.info({ activeEmails: globalDetails.activeEmails });

        logger.info('Fetched all the active users for email notification');
      },
      {
        scheduled: true,
        timezone: 'Asia/Kolkata',
      },
    );
  }
}
