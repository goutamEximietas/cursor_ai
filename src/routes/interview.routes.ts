import { NextFunction, Request, Response, Router } from 'express';
import { InterviewAttributes } from '../database/models/Interview.models';
import InterviewService from '../services/Interview.service';
import { interviewSchema } from '../validations/interview.validation';
import auth from './middleware/auth.middleware';
import ApplicationRepository from '../database/repositories/Application.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { applicationStatus, roles } from '../utils/constants.utils';
import { sendEmail } from '../utils/sendMail.utils';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import {
  compareTimes,
  isCurrentDateGreaterThanPastDate,
} from '../utils/functions.utils';
import {
  getApplicantMailTemplate,
  getRescheduleInterviewTemplate,
  getScheduleInterviewTemplate,
} from '../utils/mailTemplates';
import { envConfiguration } from '../configs/env.config';
import { frontendURL } from '../utils/constants.utils';
// import user from './users.routes'
import {
  createGoogleMeetEvent,
  rescheduleGoogleMeetEvent,
  googleCalenderEventForWalkInInterview,
  cancelGoogleMeetEvent,
} from '../utils/googleMeetFunctions.utils';
import { oauth2Client } from './users.routes';
import { refreshTokenMiddleware } from './middleware/refreshToken.middleware';
import { getS3DocumentURL } from '../utils/aws.utils';
import UserService from '../services/User.service';
const { sequelize } = require('../../models/index');

function interview() {
  const router = Router();
  const service = new InterviewService();
  const applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  const requisitionRepository: RequisitionRepository =
    new RequisitionRepository();
  const feedbackRepository: FeedbackRepository = new FeedbackRepository();
  const userService = new UserService();

  router.post(
    '/',
    auth,
    refreshTokenMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction();
      try {
        const role = (req as any)?.user?.role;
        const createdBy = (req as any)?.user?.email ?? '';
        const updatedBy = (req as any)?.user?.email ?? '';
        if (role !== roles.HR_RECRUITER) {
          await transaction.rollback();
          return res.error(
            'You are not authorized to schedule Interview',
            null,
            'Unauthorized',
            401,
          );
        }
        const {
          requisitionID,
          applicationID,
          roundNumber,
          roundName,
          startTime,
          endTime,
          date,
          interviewLink = null,
          isVirtualInterview = true,
          panelists,
        } = req.body;
        const errorValidation = interviewSchema?.validate(req.body, {
          allowUnknown: true,
        });
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          await transaction.rollback();
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'IN-PO-1',
            400,
          );
        }
        const getApplicationDetails =
          await applicationRepository.readById(applicationID);
        if (!getApplicationDetails) {
          await transaction.rollback();
          return res.error(
            'Unable to get the application details',
            null,
            'IN-PO-5',
            500,
          );
        }
        if (
          [
            applicationStatus.ABSCONDED,
            applicationStatus.CANCELLED,
            applicationStatus.DID_NOT_JOIN,
            applicationStatus.JOINED,
            applicationStatus.OFFERED,
            applicationStatus.OFFER_DECLINED,
            applicationStatus.SCREENING,
            applicationStatus.SCREEN_REJECT,
            applicationStatus.REJECT,
          ].includes(getApplicationDetails?.applicationStatus)
        ) {
          await transaction.rollback();
          return res.error(
            'Interview cannot be scheduled at this stage',
            null,
            'IN-PO-7',
            500,
          );
        }
        const createInterview: InterviewAttributes = {
          requisitionID,
          applicationID,
          roundNumber,
          roundName,
          interviewStartTime: startTime,
          interviewEndTime: endTime,
          date,
          interviewers: panelists,
          isVirtualInterview,
          interviewLink, //Remove this code when google meet link is sent through backend
          createdBy: createdBy,
          updatedBy: updatedBy,
        };
        const response = await service.createInterview(
          createInterview,
          transaction,
        );
        if (!response) {
          await transaction.rollback();
          return res.error(
            'Error while creating Interview',
            null,
            'IN-PO-3',
            500,
          );
        }
        const createFeedbackResponse =
          await feedbackRepository.createWithTransaction(
            {
              interviewID: response?.interviewID ?? '',
              applicationID,
              roundName,
              roundNumber,
              feedback: {
                questionAsked: '',
                answers: '',
                skillScores: {},
              },
              overallRemarks: '',
              feedbackStatus: 'PENDING',
              createdBy,
              updatedBy,
            },
            transaction,
          );
        if (!createFeedbackResponse) {
          await transaction.rollback();
          return res.error(
            'Error while creating Feedback',
            null,
            'IN-PO-4',
            500,
          );
        }
        let newInterview: InterviewAttributes = {} as InterviewAttributes;
        const hrRecruiterDetails =
          await service.getHrRecruiterDetails(createdBy);
        // const recruiterName = hrRecruiterDetails.name;
        const feedbackID = createFeedbackResponse.feedbackID;
        const resumeFileKey = getApplicationDetails.resumeFileKey;
        const presignedUrlLink = await getS3DocumentURL({
          Key: resumeFileKey.key,
          Expires: 24 * 60 * 60 * 7, //7 days max for presigned url cannot be more than that
        });
        if (!presignedUrlLink.success) {
          await transaction.rollback();
          throw new Error('Unable to get the presigned url link.');
        }
        const resumeFileLink = presignedUrlLink.data;
        const applicantEmail = getApplicationDetails?.email ?? '';
        const applicantName = getApplicationDetails?.name ?? '';
        const attendees = [...panelists, applicantEmail];
        const attendeesFormatted = attendees?.map((email) => ({
          email,
        }));
        const resume = {
          key: resumeFileLink,
          type: resumeFileKey.type,
          name: applicantName,
        };
        const requisitionDetails =
          await requisitionRepository.readById(requisitionID);
        const designation = requisitionDetails?.designation ?? '';
        const feedbackLink = `https://${frontendURL[envConfiguration.ENVIRONMENT]}/add-feedback/${feedbackID}`;
        const title = requisitionDetails?.title ?? '';
        if (isVirtualInterview === false) {
          const calenderId = await googleCalenderEventForWalkInInterview(
            oauth2Client,
            startTime,
            endTime,
            attendeesFormatted,
            date,
            roundNumber,
            designation,
            resume as any,
            // feedbackLink,
            title,
            requisitionID,
            applicationID,
            hrRecruiterDetails,
          );
          newInterview = {
            requisitionID,
            applicationID,
            roundNumber,
            interviewID: response.interviewID,
            roundName,
            interviewStartTime: startTime,
            interviewEndTime: endTime,
            date,
            interviewers: panelists,
            isVirtualInterview,
            interviewLink,
            createdBy: createdBy,
            updatedBy: updatedBy,
            googleMeetEventId: calenderId.id as any, //Uncomment this when google meet link is sent
            // googleMeetEventId: "",
          };
        } else {
          const googleMeetData = await createGoogleMeetEvent(
            oauth2Client,
            startTime,
            endTime,
            attendeesFormatted,
            date,
            roundNumber,
            designation,
            resume as any,
            // feedbackLink,
            title,
            requisitionID,
            applicationID,
            hrRecruiterDetails,
          );
          const googleMeetLink = googleMeetData.hangoutLink;
          const googleMeetEventId = googleMeetData.id;

          newInterview = {
            requisitionID,
            applicationID,
            roundNumber,
            interviewID: response.interviewID,
            roundName,
            interviewStartTime: startTime,
            interviewEndTime: endTime,
            date,
            interviewLink: googleMeetLink as any, //Uncomment when google meet link works
            // interviewLink,
            interviewers: panelists,
            createdBy: createdBy,
            updatedBy: updatedBy,
            googleMeetEventId: googleMeetEventId as any,
            // googleMeetEventId: "",
            isVirtualInterview,
          };
        }
        const updatedResponse = await service.updateInterview(
          newInterview,
          transaction,
        );
        if (!updatedResponse) {
          await transaction.rollback();
          return res.error(
            'Error while updating the meeting information in the interview',
            null,
            'IN-PO-8',
            500,
          );
        }

        // const currentDate = new Date();
        // const givenDate = new Date(date);
        // const emailSubject = 'Interview Schedule';
        // const emailBodyForApplicant = getApplicantMailTemplate({ applicantName, startTime, endTime, interviewLink, date, interviewType: isVirtualInterview ? 'Virtual' : 'In-Person' });
        // panelists.forEach(async (panelist: string) => {
        //   const panelistDetails = await userService.readUser(panelist);
        //   const panelistEmail = panelist;
        //   let formattedName = '';
        //   if (!panelistDetails) {
        //     const panelistEmailParts = panelist.split('@');
        //     const panelistNameFromEmail =
        //       panelistEmailParts.length > 0 ? panelistEmailParts[0] : '';
        //     formattedName = panelistNameFromEmail
        //       .split('.')
        //       .map(
        //         (part) =>
        //           part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
        //       )
        //       .join(' ');
        //   }
        //   const panelistName = panelistDetails?.name ?? formattedName;
        //   /**
        //    * This code has to commented out in case the link to give feedback has to be sent
        //    */
        //   // const emailBody = sendFeedbackLinkTemplateOnInterviewSchedule({
        //   //   panelistName,
        //   //   startTime,
        //   //   endTime,
        //   //   date,
        //   //   feedbackID,
        //   // });
        //   const emailBody = getScheduleInterviewTemplate({ panelistName, startTime, endTime, interviewLink, date, interviewType: isVirtualInterview ? 'Virtual' : 'In-Person' })
        //   //Don't use async in the below function as it should be async function
        //   if (
        //     envConfiguration.ENVIRONMENT !==
        //     envConfiguration.DEV_ENVIRONMENT_NAME
        //   ) {
        //     if (isCurrentDateGreaterThanPastDate(currentDate, givenDate)) {
        //       await sendEmail(panelistEmail, emailSubject, emailBody);
        //     }
        //   }
        // });
        // if (envConfiguration.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME) {
        //   if (isCurrentDateGreaterThanPastDate(currentDate, givenDate)) {
        //     sendEmail(applicantEmail, emailSubject, emailBodyForApplicant);
        //   }
        // }
        // const resumeFileLink = presignedUrlLink.data;
        // const applicantEmail = getApplicationDetails?.email ?? '';
        // const applicantName = getApplicationDetails?.name ?? '';
        // const attendees = [...panelists, applicantEmail];
        // const attendeesFormatted = attendees?.map((email) => ({ email }));
        // const resume = {
        //   key: resumeFileLink,
        //   type: resumeFileKey.type,
        //   name: applicantName,
        // };
        // const requisitionDetails =
        //   await requisitionRepository.readById(requisitionID);
        // const designation = requisitionDetails?.designation ?? '';
        // const feedbackLink = `https://${frontendURL[envConfiguration.ENVIRONMENT]}/add-feedback/${feedbackID}`;
        // if (isVirtualInterview === false) {
        //   const calenderId = await googleCalenderEventForWalkInInterview(
        //     oauth2Client,
        //     startTime,
        //     endTime,
        //     attendeesFormatted,
        //     date,
        //     roundNumber,
        //     designation,
        //     resume as any,
        //     // feedbackLink,
        //   );
        //   var newInterview: InterviewAttributes = {
        //     requisitionID,
        //     applicationID,
        //     roundNumber,
        //     interviewID: response.interviewID,
        //     roundName,
        //     interviewStartTime: startTime,
        //     interviewEndTime: endTime,
        //     date,
        //     interviewers: panelists,
        //     isVirtualInterview,
        //     interviewLink,
        //     createdBy: createdBy,
        //     updatedBy: updatedBy,
        //     googleMeetEventId: calenderId.id as any,
        //   };
        // } else {
        //   const googleMeetData = await createGoogleMeetEvent(
        //     oauth2Client,
        //     startTime,
        //     endTime,
        //     attendeesFormatted,
        //     date,
        //     roundNumber,
        //     designation,
        //     resume as any,
        //     // feedbackLink,
        //   );
        //   const googleMeetLink = googleMeetData.hangoutLink;
        //   const googleMeetEventId = googleMeetData.id;

        //   var newInterview: InterviewAttributes = {
        //     requisitionID,
        //     applicationID,
        //     roundNumber,
        //     interviewID: response.interviewID,
        //     roundName,
        //     interviewStartTime: startTime,
        //     interviewEndTime: endTime,
        //     date,
        //     interviewLink: googleMeetLink as any,
        //     interviewers: panelists,
        //     createdBy: createdBy,
        //     updatedBy: updatedBy,
        //     googleMeetEventId: googleMeetEventId as any,
        //     isVirtualInterview,
        //   };
        // }
        // const updatedResponse = await service.updateInterview(newInterview);
        // if (!updatedResponse) {
        //   return res.error(
        //     'Error while updating the meeting information in the interview',
        //     null,
        //     'IN-PO-8',
        //     500,
        //   );
        // }

        // const currentDate = new Date();
        // const givenDate = new Date(date);
        // const emailSubject = 'Interview Schedule';
        // // const emailBodyForApplicant = getApplicantMailTemplate({ applicantName, startTime, endTime, interviewLink, date });
        // panelists.forEach(async (panelist: string) => {
        //   const panelistDetails = await userService.readUser(panelist);
        //   const panelistEmail = panelist;
        //   let formattedName = '';
        //   if (!panelistDetails) {
        //     const panelistEmailParts = panelist.split('@');
        //     const panelistNameFromEmail =
        //       panelistEmailParts.length > 0 ? panelistEmailParts[0] : '';
        //     formattedName = panelistNameFromEmail
        //       .split('.')
        //       .map(
        //         (part) =>
        //           part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
        //       )
        //       .join(' ');
        //   }
        //   const panelistName = panelistDetails?.name ?? formattedName;
        //   const emailBody = sendFeedbackLinkTemplateOnInterviewSchedule({
        //     panelistName,
        //     startTime,
        //     endTime,
        //     date,
        //     feedbackID,
        //   });
        //   //Don't use async in the below function as it should be async function
        //   if (
        //     envConfiguration.ENVIRONMENT ===
        //     envConfiguration.DEV_ENVIRONMENT_NAME
        //   ) {
        //     if (isCurrentDateGreaterThanPastDate(currentDate, givenDate)) {
        //       await sendEmail(panelistEmail, emailSubject, emailBody);
        //     }
        //   }
        // });
        // if (
        //   envConfiguration.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME
        // ) {
        //   if (isCurrentDateGreaterThanPastDate(currentDate, givenDate)) {
        //     sendEmail(applicantEmail, emailSubject, emailBodyForApplicant);
        //   }
        // }
        await transaction.commit();
        return res.success(
          'Interview created successfully and email has been send to panelist',
          updatedResponse,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.get(
    '/:interviewID',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const role = (req as any)?.user?.role;
        const userEmail = (req as any)?.user?.email;
        // if (role !== roles.HR_RECRUITER && role !== roles.PANELIST) {
        //   return res.error('Unauthorized Access', null, 'Unauthorized', 401);
        // }
        const interviewId: string = req?.params?.interviewID ?? '';
        const interviewDetailsResponse =
          await service.getInterviewDetails(interviewId);
        const interviewDetails =
          interviewDetailsResponse?.interviewDetails ?? {};
        const interviewersList =
          interviewDetailsResponse?.interviewDetails?.interviewers ?? [];
        if (!interviewersList.includes(userEmail)) {
          return res.error('Unauthorized user', null, 'IR-GI-1');
        }
        const feedbackDetails = interviewDetailsResponse?.feedbackDetails ?? {};
        const applicationID = interviewDetails.applicationID;
        const applicationDetails =
          await applicationRepository.readById(applicationID);
        const skillsArray = applicationDetails?.skills ?? [];
        const skillRating: any = {};

        skillsArray.forEach((skill) => {
          skillRating[skill] = 0;
        });
        const response = {
          ...(interviewDetails?.dataValues ?? {}),
          ...(feedbackDetails?.dataValues ?? {
            feedbackStatus: 'PENDING',
          }),
          skillRating,
          candidateName: applicationDetails?.name ?? '',
          skills: skillsArray,
        };
        return res.success(
          'Interview details fetched successfully',
          response,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );

  // Uncomment this route when google meet invite works
  router.put(
    '/',
    auth,
    refreshTokenMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction();
      try {
        const role = (req as any)?.user?.role;
        const createdBy = (req as any)?.user?.email ?? '';
        const updatedBy = (req as any)?.user?.email ?? '';
        if (role !== roles.HR_RECRUITER) {
          await transaction.rollback();
          return res.error(
            'You are not authorized to schedule Interview',
            null,
            'Unauthorized',
            401,
          );
        }
        const {
          requisitionID,
          applicationID,
          roundNumber,
          roundName,
          startTime,
          endTime,
          date,
          interviewLink,
          panelists,
          interviewID,
          isVirtualInterview = true,
        } = req.body;
        let newEvent: any = '';
        let newMeetLink: any = '';
        let meetId: any = '';
        const errorValidation = interviewSchema?.validate(req.body, {
          allowUnknown: true,
        });
        if (errorValidation?.error) {
          await transaction.rollback();
          return res.error(
            'Invalid Input or missing required fields',
            null,
            'IN-PATCH-1',
            400,
          );
        }
        const interviewDetailsPriorToUpdate =
          await service.getInterviewById(interviewID);
        if (!interviewDetailsPriorToUpdate) {
          await transaction.rollback();
          return res.error(
            'Unable to find interview details',
            null,
            'IN-PATCH-2',
            500,
          );
        }
        const {
          interviewEndTime: oldInterviewEndTime,
          interviewStartTime: oldInterviewStartTime,
          date: oldInterviewDate,
          interviewLink: oldInterviewLink,
          interviewers: oldInterviewers,
          isVirtualInterview: oldVirtualInterviewData = true,
          roundNumber: interviewRoundNumber,
          googleMeetEventId: eventId = null,
        } = interviewDetailsPriorToUpdate ?? {};

        if (
          new Date(date).getDate() !==
            new Date(oldInterviewDate as Date).getDate() ||
          compareTimes(oldInterviewEndTime as string, endTime) ||
          compareTimes(oldInterviewStartTime as string, startTime) ||
          oldInterviewers !== panelists ||
          isVirtualInterview !== oldVirtualInterviewData
        ) {
          const getApplicationDetails =
            await applicationRepository.readById(applicationID);
          if (!getApplicationDetails) {
            await transaction.rollback();
            return res.error(
              'Unable to get the application details',
              null,
              'IN-PATCH-3',
              500,
            );
          }
          const resumeFileKey = getApplicationDetails.resumeFileKey;
          const presignedUrlLink = await getS3DocumentURL({
            Key: resumeFileKey.key,
            Expires: 24 * 60 * 60 * 7, //7 days max for presigned url cannot be more than that
          });
          if (!presignedUrlLink.success) {
            await transaction.rollback();
            throw new Error('Unable to get the presigned url link.');
          }
          const resumeFileLink = presignedUrlLink.data;
          const applicantName = getApplicationDetails?.name ?? '';
          const resume = {
            key: resumeFileLink,
            type: resumeFileKey.type,
            name: applicantName,
          };
          const interviewDetailsResponse =
            await service.getInterviewDetails(interviewID);
          const feedbackDetails =
            interviewDetailsResponse?.feedbackDetails ?? {};
          const feedbackID = feedbackDetails.feedbackID;
          const feedbackLink = `https://${frontendURL[envConfiguration.ENVIRONMENT]}/add-feedback/${feedbackID}`;
          const hrRecruiterDetails =
            await service.getHrRecruiterDetails(updatedBy);
          const requisitionDetails =
            await requisitionRepository.readById(requisitionID);
          const title = requisitionDetails?.title ?? '';
          const designation = requisitionDetails?.designation ?? '';
          const applicantEmail = getApplicationDetails?.email ?? '';
          const attendees = [...panelists, applicantEmail];
          const attendeesFormatted = attendees.map((email) => ({
            email,
          }));
          if (!isVirtualInterview && oldVirtualInterviewData) {
            if (eventId) {
              const cancelMeetEvent = await cancelGoogleMeetEvent(
                oauth2Client,
                eventId,
              );
              if (!cancelMeetEvent) {
                await transaction.rollback();
                return res.error(
                  'Unable to delete previous Google meet event',
                  null,
                  'IN-PATCH-4',
                  500,
                );
              }
            }
            try {
              const recreatedEvent =
                await googleCalenderEventForWalkInInterview(
                  oauth2Client,
                  startTime,
                  endTime,
                  attendeesFormatted,
                  date,
                  interviewRoundNumber as any,
                  designation,
                  resume as any,
                  // feedbackLink,
                  title,
                  requisitionID,
                  applicationID,
                  hrRecruiterDetails,
                );
              meetId = recreatedEvent.id;
            } catch (error) {
              await transaction.rollback();
              return res.error(
                'Error while rescheduling Google Meet event',
                null,
                'IN-PATCH-5',
                500,
              );
            }
          } else if (isVirtualInterview && !oldVirtualInterviewData) {
            if (eventId) {
              const cancelMeetEvent = await cancelGoogleMeetEvent(
                oauth2Client,
                eventId,
              );
              if (!cancelMeetEvent) {
                await transaction.rollback();
                return res.error(
                  'Unable to delete the previous Google meet event',
                  null,
                  'IN-PATCH-6',
                  500,
                );
              }
            }
            try {
              const recreatedEvent = await createGoogleMeetEvent(
                oauth2Client,
                startTime,
                endTime,
                attendeesFormatted,
                date,
                interviewRoundNumber as any,
                designation,
                resume as any,
                // feedbackLink,
                title,
                requisitionID,
                applicationID,
                hrRecruiterDetails,
              );
              meetId = recreatedEvent.id;
              newMeetLink = recreatedEvent.hangoutLink;
            } catch (error) {
              await transaction.rollback();
              return res.error(
                'Error while rescheduling Google Meet event',
                null,
                'IN-PATCH-7',
                500,
              );
            }
          } else {
            if (eventId) {
              try {
                let modeOfInterview: string;
                if (isVirtualInterview) {
                  modeOfInterview = 'Video Conference';
                } else {
                  modeOfInterview = 'WalkIn';
                }
                newEvent = await rescheduleGoogleMeetEvent(
                  oauth2Client,
                  eventId,
                  startTime,
                  endTime,
                  date,
                  attendeesFormatted,
                  modeOfInterview,
                  requisitionID,
                  applicationID,
                  hrRecruiterDetails,
                  resume as any,
                );
                newMeetLink = newEvent?.hangsOutLink;
                meetId = newEvent?.id;
              } catch (error) {
                await transaction.rollback();
                console.error(error);
                return res.error(
                  'Error while rescheduling Google Meet event',
                  null,
                  'IN-PATCH-8',
                  500,
                );
              }
            } else if (isVirtualInterview) {
              try {
                const newGoogleMeetEvent = await createGoogleMeetEvent(
                  oauth2Client,
                  startTime,
                  endTime,
                  attendeesFormatted,
                  date,
                  roundNumber,
                  designation,
                  resume as any,
                  // feedbackLink
                  title,
                  requisitionID,
                  applicationID,
                  hrRecruiterDetails,
                );
                newMeetLink = newGoogleMeetEvent?.hangoutLink;
                meetId = newGoogleMeetEvent?.id;
              } catch (error) {
                await transaction.rollback();
                return res.error(
                  'Error while rescheduling Google Meet event',
                  null,
                  'IN-PATCH-9',
                  500,
                );
              }
            } else {
              try {
                const recreatedEvent =
                  await googleCalenderEventForWalkInInterview(
                    oauth2Client,
                    startTime,
                    endTime,
                    attendeesFormatted,
                    date,
                    interviewRoundNumber as any,
                    designation,
                    resume as any,
                    // feedbackLink,
                    title,
                    requisitionID,
                    applicationID,
                    hrRecruiterDetails,
                  );
                meetId = recreatedEvent.id;
              } catch (error) {
                await transaction.rollback();
                return res.error(
                  'Error while rescheduling Google Meet event',
                  null,
                  'IN-PATCH-10',
                  500,
                );
              }
            }
          }

          // panelists.forEach((panelist: string) => {
          //   const panelistEmail = panelist;
          //   const emailSubject = 'Interview Schedule';
          //   const panelistEmailParts = panelist.split('@');
          //   const panelistName =
          //     panelistEmailParts.length > 0 ? panelistEmailParts[0] : '';
          //   const emailBody = getRescheduleInterviewTemplate({
          //     interviewLink,
          //     startTime,
          //     endTime,
          //     date,
          //     panelistName,
          //   });
          //   //Don't use async in the below function as it should be async function
          //   if (
          //     envConfiguration.ENVIRONMENT !==
          //     envConfiguration.DEV_ENVIRONMENT_NAME
          //   ) {
          //     sendEmail(panelistEmail, emailSubject, emailBody);
          //   }
          // });
        }
        const newInterview: InterviewAttributes = {
          requisitionID,
          applicationID,
          interviewID,
          roundNumber,
          roundName,
          isVirtualInterview,
          interviewStartTime: startTime,
          interviewEndTime: endTime,
          date,
          interviewLink: newMeetLink as any,
          interviewers: panelists,
          createdBy: createdBy,
          updatedBy: updatedBy,
          googleMeetEventId: meetId as any,
        };
        const response = await service.updateInterview(
          newInterview,
          transaction,
        );
        if (!response) {
          await transaction.rollback();
          return res.error(
            'Error while creating Interview',
            null,
            'IN-PATCH-11',
            500,
          );
        }
        // if (new Date(date).getDate() !== new Date(oldInterviewDate as Date).getDate() ||
        //   compareTimes(oldInterviewEndTime as string, endTime) ||
        //   compareTimes(oldInterviewStartTime as string, startTime) || interviewLink !== oldInterviewLink) {
        //   panelists.forEach((panelist: string) => {
        //     const panelistEmail = panelist;
        //     const emailSubject = 'Interview Schedule';
        //     const panelistEmailParts = panelist.split('@');
        //     const panelistName =
        //       panelistEmailParts.length > 0 ? panelistEmailParts[0] : '';
        //     const emailBody = getRescheduleInterviewTemplate({ interviewLink, startTime, endTime, date, panelistName })
        //     //Don't use async in the below function as it should be async function
        //     if (envConfiguration.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME) {
        //       sendEmail(panelistEmail, emailSubject, emailBody);
        //     }
        //   });
        // }
        await transaction.commit();
        return res.success(
          'Interview details updated successfully',
          response,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );

  //This route is duplicated kept just in case if required later
  // router.put(
  //   '/',
  //   auth,
  //   refreshTokenMiddleware,
  //   async (req: Request, res: Response, next: NextFunction) => {
  //     try {
  //       const role = (req as any)?.user?.role;
  //       const createdBy = (req as any)?.user?.email ?? '';
  //       const updatedBy = (req as any)?.user?.email ?? '';
  //       if (role !== roles.HR_RECRUITER) {
  //         return res.error(
  //           'You are not authorized to schedule Interview',
  //           null,
  //           'Unauthorized',
  //           401,
  //         );
  //       }
  //       const {
  //         requisitionID,
  //         applicationID,
  //         roundNumber,
  //         roundName,
  //         startTime,
  //         endTime,
  //         date,
  //         interviewLink,
  //         panelists,
  //         interviewID,
  //         isVirtualInterview = true,
  //         googleMeetEventId = ""
  //       } = req.body;
  //       let newEvent: any = '';
  //       let newMeetLink: any = '';
  //       let meetId: any = '';
  //       const errorValidation = interviewSchema?.validate(req.body, {
  //         allowUnknown: true,
  //       });
  //       if (errorValidation?.error) {
  //         return res.error(
  //           'Invalid Input or missing required fields',
  //           null,
  //           'IN-PATCH-1',
  //           400,
  //         );
  //       }
  //       const interviewDetailsPriorToUpdate =
  //         await service.getInterviewById(interviewID);
  //       if (!interviewDetailsPriorToUpdate) {
  //         return res.error(
  //           'Unable to find interview details',
  //           null,
  //           'IN-PATCH-2',
  //           500,
  //         );
  //       }
  //       const {
  //         interviewEndTime: oldInterviewEndTime,
  //         interviewStartTime: oldInterviewStartTime,
  //         date: oldInterviewDate,
  //         interviewLink: oldInterviewLink,
  //         interviewers: oldInterviewers,
  //         isVirtualInterview: oldVirtualInterviewData = true,
  //         roundNumber: interviewRoundNumber,
  //         googleMeetEventId: eventId = null,
  //       } = interviewDetailsPriorToUpdate ?? {};

  //       if (
  //         new Date(date).getDate() !==
  //         new Date(oldInterviewDate as Date).getDate() ||
  //         compareTimes(oldInterviewEndTime as string, endTime) ||
  //         compareTimes(oldInterviewStartTime as string, startTime) ||
  //         oldInterviewers !== panelists ||
  //         isVirtualInterview !== oldVirtualInterviewData
  //       ) {
  //         const getApplicationDetails =
  //           await applicationRepository.readById(applicationID);
  //         if (!getApplicationDetails)
  //           return res.error(
  //             'Unable to get the application details',
  //             null,
  //             'IN-PATCH-3',
  //             500,
  //           );
  //         const resumeFileKey = getApplicationDetails.resumeFileKey;
  //         const presignedUrlLink = await getS3DocumentURL({
  //           Key: resumeFileKey.key,
  //           Expires: 24 * 60 * 60 * 7, //7 days max for presigned url cannot be more than that
  //         });
  //         if (!presignedUrlLink.success) {
  //           throw new Error('Unable to get the presigned url link.');
  //         }
  //         const resumeFileLink = presignedUrlLink.data;
  //         const applicantName = getApplicationDetails?.name ?? '';
  //         const resume = {
  //           key: resumeFileLink,
  //           type: resumeFileKey.type,
  //           name: applicantName,
  //         };
  //         const interviewDetailsResponse =
  //           await service.getInterviewDetails(interviewID);
  //         const feedbackDetails =
  //           interviewDetailsResponse?.feedbackDetails ?? {};
  //         const feedbackID = feedbackDetails.feedbackID;
  //         const feedbackLink = `https://${frontendURL[envConfiguration.ENVIRONMENT]}/add-feedback/${feedbackID}`;

  //         const requisitionDetails =
  //           await requisitionRepository.readById(requisitionID);
  //         const designation = requisitionDetails?.designation ?? '';
  //         const applicantEmail = getApplicationDetails?.email ?? '';
  //         const attendees = [...panelists, applicantEmail];
  //         const attendeesFormatted = attendees.map((email) => ({ email }));
  //         if (!isVirtualInterview && oldVirtualInterviewData) {
  //           if (eventId) {
  //             const cancelMeetEvent = await cancelGoogleMeetEvent(
  //               oauth2Client,
  //               eventId,
  //             );
  //             if (!cancelMeetEvent) {
  //               return res.error(
  //                 'Unable to delete previous Google meet event',
  //                 null,
  //                 'IN-PATCH-4',
  //                 500,
  //               );
  //             }
  //           }
  //           try {
  //             const recreatedEvent =
  //               await googleCalenderEventForWalkInInterview(
  //                 oauth2Client,
  //                 startTime,
  //                 endTime,
  //                 attendeesFormatted,
  //                 date,
  //                 interviewRoundNumber as any,
  //                 designation,
  //                 resume as any,
  //                 // feedbackLink,
  //               );
  //             meetId = recreatedEvent.id;
  //           } catch (error) {
  //             return res.error(
  //               'Error while rescheduling Google Meet event',
  //               null,
  //               'IN-PATCH-5',
  //               500,
  //             );
  //           }
  //         } else if (isVirtualInterview && !oldVirtualInterviewData) {
  //           if (eventId) {
  //             const cancelMeetEvent = await cancelGoogleMeetEvent(
  //               oauth2Client,
  //               eventId,
  //             );
  //             if (!cancelMeetEvent) {
  //               return res.error(
  //                 'Unable to delete the previous Google meet event',
  //                 null,
  //                 'IN-PATCH-6',
  //                 500,
  //               );
  //             }
  //           }
  //           try {
  //             const recreatedEvent = await createGoogleMeetEvent(
  //               oauth2Client,
  //               startTime,
  //               endTime,
  //               attendeesFormatted,
  //               date,
  //               interviewRoundNumber as any,
  //               designation,
  //               resume as any,
  //               // feedbackLink,
  //             );
  //             meetId = recreatedEvent.id;
  //             newMeetLink = recreatedEvent.hangoutLink;
  //           } catch (error) {
  //             return res.error(
  //               'Error while rescheduling Google Meet event',
  //               null,
  //               'IN-PATCH-7',
  //               500,
  //             );
  //           }
  //         } else {
  //           if (eventId) {
  //             try {
  //               newEvent = await rescheduleGoogleMeetEvent(
  //                 oauth2Client,
  //                 eventId,
  //                 startTime,
  //                 endTime,
  //                 date,
  //                 attendeesFormatted,
  //               );
  //               newMeetLink = newEvent?.hangsOutLink;
  //               meetId = newEvent?.id;
  //             } catch (error) {
  //               return res.error(
  //                 'Error while rescheduling Google Meet event',
  //                 null,
  //                 'IN-PATCH-8',
  //                 500,
  //               );
  //             }
  //           } else if (isVirtualInterview) {
  //             try {
  //               const newGoogleMeetEvent = await createGoogleMeetEvent(
  //                 oauth2Client,
  //                 startTime,
  //                 endTime,
  //                 attendeesFormatted,
  //                 date,
  //                 roundNumber,
  //                 designation,
  //                 resume as any,
  //               );
  //               newMeetLink = newGoogleMeetEvent?.hangoutLink;
  //               meetId = newGoogleMeetEvent?.id;
  //             } catch (error) {
  //               return res.error(
  //                 'Error while rescheduling Google Meet event',
  //                 null,
  //                 'IN-PATCH-9',
  //                 500,
  //               );
  //             }
  //           } else {
  //             try {
  //               const recreatedEvent =
  //                 await googleCalenderEventForWalkInInterview(
  //                   oauth2Client,
  //                   startTime,
  //                   endTime,
  //                   attendeesFormatted,
  //                   date,
  //                   interviewRoundNumber as any,
  //                   designation,
  //                   resume as any,
  //                   // feedbackLink,
  //                 );
  //               meetId = recreatedEvent.id;
  //             } catch (error) {
  //               return res.error(
  //                 'Error while rescheduling Google Meet event',
  //                 null,
  //                 'IN-PATCH-10',
  //                 500,
  //               );
  //             }
  //           }
  //         }

  //         // panelists.forEach((panelist: string) => {
  //         //   const panelistEmail = panelist;
  //         //   const emailSubject = 'Interview Schedule';
  //         //   const panelistEmailParts = panelist.split('@');
  //         //   const panelistName =
  //         //     panelistEmailParts.length > 0 ? panelistEmailParts[0] : '';
  //         //   const emailBody = getRescheduleInterviewTemplate({
  //         //     interviewLink,
  //         //     startTime,
  //         //     endTime,
  //         //     date,
  //         //     panelistName,
  //         //   });
  //         //   //Don't use async in the below function as it should be async function
  //         //   if (
  //         //     envConfiguration.ENVIRONMENT !==
  //         //     envConfiguration.DEV_ENVIRONMENT_NAME
  //         //   ) {
  //         //     sendEmail(panelistEmail, emailSubject, emailBody);
  //         //   }
  //         // });
  //       }
  //       const newInterview: InterviewAttributes = {
  //         requisitionID,
  //         applicationID,
  //         interviewID,
  //         roundNumber,
  //         roundName,
  //         isVirtualInterview,
  //         interviewStartTime: startTime,
  //         interviewEndTime: endTime,
  //         date,
  //         interviewLink: newMeetLink as any,
  //         interviewers: panelists,
  //         createdBy: createdBy,
  //         updatedBy: updatedBy,
  //         googleMeetEventId,
  //       };
  //       const response = await service.updateInterview(newInterview);
  //       if (!response) {
  //         return res.error(
  //           'Error while creating Interview',
  //           null,
  //           'IN-PATCH-11',
  //           500,
  //         );
  //       }
  //       // if (new Date(date).getDate() !== new Date(oldInterviewDate as Date).getDate() ||
  //       //   compareTimes(oldInterviewEndTime as string, endTime) ||
  //       //   compareTimes(oldInterviewStartTime as string, startTime) || interviewLink !== oldInterviewLink) {
  //       //   panelists.forEach((panelist: string) => {
  //       //     const panelistEmail = panelist;
  //       //     const emailSubject = 'Interview Schedule';
  //       //     const panelistEmailParts = panelist.split('@');
  //       //     const panelistName =
  //       //       panelistEmailParts.length > 0 ? panelistEmailParts[0] : '';
  //       //     const emailBody = getRescheduleInterviewTemplate({ interviewLink, startTime, endTime, date, panelistName })
  //       //     //Don't use async in the below function as it should be async function
  //       //     if (envConfiguration.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME) {
  //       //       sendEmail(panelistEmail, emailSubject, emailBody);
  //       //     }
  //       //   });
  //       // }
  //       return res.success(
  //         'Interview details updated successfully',
  //         response,
  //         200,
  //       );
  //     } catch (error) {
  //       next(error);
  //     }
  //   },
  // );
  // router.put(
  //   '/',
  //   auth,
  //   async (req: Request, res: Response, next: NextFunction) => {
  //     const transaction = await sequelize.transaction();
  //     try {
  //       const role = (req as any)?.user?.role;
  //       const createdBy = (req as any)?.user?.email ?? '';
  //       const updatedBy = (req as any)?.user?.email ?? '';
  //       if (role !== roles.HR_RECRUITER) {
  //         await transaction.rollback();
  //         return res.error(
  //           'You are not authorized to schedule Interview',
  //           null,
  //           'Unauthorized',
  //           401,
  //         );
  //       }
  //       const {
  //         // eventId,
  //         requisitionID,
  //         applicationID,
  //         roundNumber,
  //         roundName,
  //         startTime,
  //         endTime,
  //         date,
  //         interviewLink,
  //         panelists,
  //         interviewID,
  //         isVirtualInterview = true,
  //         googleMeetEventId = ""
  //       } = req.body;
  //       const errorValidation = interviewSchema?.validate(req.body, {
  //         allowUnknown: true,
  //       });
  //       if (errorValidation?.error) {
  //         await transaction.rollback();
  //         return res.error(
  //           'Invalid Input or missing required fields',
  //           null,
  //           'IN-PATCH-1',
  //           400,
  //         );
  //       }

  //       const newInterview: InterviewAttributes = {
  //         requisitionID,
  //         applicationID,
  //         interviewID,
  //         roundNumber,
  //         roundName,
  //         interviewStartTime: startTime,
  //         interviewEndTime: endTime,
  //         date,
  //         interviewLink,
  //         interviewers: panelists,
  //         createdBy: createdBy,
  //         updatedBy: updatedBy,
  //         googleMeetEventId,
  //         isVirtualInterview
  //       };
  //       const interviewDetailsPriorToUpdate = await service.getInterviewById(interviewID);
  //       if (!interviewDetailsPriorToUpdate) {
  //         await transaction.rollback();
  //         return res.error('Unable to find interview details', null, 'IN-PATCH-22', 500)
  //       }
  //       const { interviewEndTime: oldInterviewEndTime, interviewStartTime: oldInterviewStartTime, date: oldInterviewDate, interviewLink: oldInterviewLink } = interviewDetailsPriorToUpdate ?? {};
  //       const response = await service.updateInterview(newInterview, transaction);
  //       if (!response) {
  //         await transaction.rollback();
  //         return res.error(
  //           'Error while creating Interview',
  //           null,
  //           'IN-PATCH-3',
  //           500,
  //         );
  //       }
  //       if (new Date(date).getDate() !== new Date(oldInterviewDate as Date).getDate() ||
  //         compareTimes(oldInterviewEndTime as string, endTime) ||
  //         compareTimes(oldInterviewStartTime as string, startTime) || interviewLink !== oldInterviewLink) {
  //         panelists.forEach((panelist: string) => {
  //           const panelistEmail = panelist;
  //           const emailSubject = 'Interview Schedule';
  //           const panelistEmailParts = panelist.split('@');
  //           const panelistName =
  //             panelistEmailParts.length > 0 ? panelistEmailParts[0] : '';
  //           const emailBody = getRescheduleInterviewTemplate({ interviewLink, startTime, endTime, date, panelistName, interviewType: isVirtualInterview ? 'Virtual' : 'In-Person' })
  //           //Don't use async in the below function as it should be async function
  //           if (envConfiguration.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME) {
  //             sendEmail(panelistEmail, emailSubject, emailBody);
  //           }
  //         });
  //       }
  //       await transaction.commit();
  //       return res.success(
  //         'Interview details updated successfully',
  //         response,
  //         200,
  //       );
  //     } catch (error) {
  //       next(error);
  //     }
  //   },
  // );
  return router;
}

export default interview;
