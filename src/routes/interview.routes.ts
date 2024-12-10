import { NextFunction, Request, Response, Router } from 'express';
import { envConfiguration } from '../configs/env.config';
import { InterviewAttributes } from '../database/models/Interview.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import InterviewService from '../services/Interview.service';
import {
  applicationStatus,
  frontendURL,
  roles,
  ROUND_REJECT_REGEX,
  ROUND_SCHEDULED_REGEX,
} from '../utils/constants.utils';
import { compareTimes } from '../utils/functions.utils';

import ApplicationService from '../services/Application.service';
import UserService from '../services/User.service';
import { getS3DocumentURL } from '../utils/aws.utils';
import {
  cancelGoogleMeetEvent,
  createGoogleMeetEvent,
  googleCalenderEventForWalkInInterview,
  rescheduleGoogleMeetEvent,
} from '../utils/googleMeetFunctions.utils';
import { interviewSchema } from '../validations/interview.validation';
import auth from './middleware/auth.middleware';
import { refreshTokenMiddleware } from './middleware/refreshToken.middleware';
import { oauth2Client } from './users.routes';
const { sequelize } = require('../../models/index');

function interview() {
  const router = Router();
  const service = new InterviewService();
  const applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  const applicationService: ApplicationService = new ApplicationService();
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
        if (![roles.HR_RECRUITER, roles.ADMIN].includes(role)) {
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
            applicationStatus.CANDIDATE_DROP,
            applicationStatus.JOINED,
            applicationStatus.OFFERED,
            applicationStatus.OFFER_DECLINED,
            applicationStatus.SCREENING,
            applicationStatus.SCREEN_HOLD,
            applicationStatus.SCREEN_REJECT,
            applicationStatus.MOVED,
          ].includes(getApplicationDetails?.applicationStatus) ||
          ROUND_REJECT_REGEX.test(getApplicationDetails?.applicationStatus) ||
          ROUND_SCHEDULED_REGEX.test(
            getApplicationDetails?.applicationStatus,
          ) ||
          getApplicationDetails.isTechnicalHold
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

        const applicantEmail = getApplicationDetails?.email ?? '';
        const applicantName = getApplicationDetails?.name ?? '';
        const attendees = [...panelists, applicantEmail];
        const attendeesFormatted = attendees?.map((email) => ({ email }));
        const hrRecruiterDetails =
          await service.getHrRecruiterDetails(createdBy);
        const requisitionDetails =
          await requisitionRepository.readById(requisitionID);
        const designation = requisitionDetails?.designation ?? '';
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
            title,
            requisitionID,
            applicationID,
            hrRecruiterDetails,
            applicantName,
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
            applicantName,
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
            interviewLink: googleMeetLink as any,
            interviewers: panelists,
            createdBy: createdBy,
            updatedBy: updatedBy,
            googleMeetEventId: googleMeetEventId as any,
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

        await transaction.commit();
        const applicationDetails =
          await applicationRepository.readById(applicationID);
        applicationService.sendEmailOnStatusChange(
          getApplicationDetails.owner as string,
          getApplicationDetails.candidateID,
          getApplicationDetails.applicationID,
          getApplicationDetails.name,
          getApplicationDetails.requisitionID,
          getApplicationDetails.applicationStatus,
          applicationDetails?.applicationStatus as string,
        );
        return res.success(
          'Interview created and google meet invite has been sent Successfully',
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
        const interviewId: string = req?.params?.interviewID ?? '';
        const interviewDetailsResponse =
          await service.getInterviewDetails(interviewId);
        const interviewDetails =
          interviewDetailsResponse?.interviewDetails ?? {};
        const interviewersList =
          interviewDetailsResponse?.interviewDetails?.interviewers ?? [];
        if (role != roles.ADMIN) {
          if (!interviewersList.includes(userEmail)) {
            return res.error('Unauthorized user', null, 'IR-GI-1');
          }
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
        if (![roles.HR_RECRUITER, roles.ADMIN].includes(role)) {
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
        if (!interviewDetailsPriorToUpdate.isInterviewValid) {
          await transaction.rollback();
          return res.error('Interview is not active', null, 'IN-PATCH-4', 500);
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
          createdBy: createdby,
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
          const applicantName = getApplicationDetails?.name ?? '';

          const interviewDetailsResponse =
            await service.getInterviewDetails(interviewID);
          const feedbackDetails =
            interviewDetailsResponse?.feedbackDetails ?? {};
          const feedbackID = feedbackDetails.feedbackID;

          const requisitionDetails =
            await requisitionRepository.readById(requisitionID);
          const hrRecruiterDetails =
            await service.getHrRecruiterDetails(createdBy);
          const designation = requisitionDetails?.designation ?? '';
          const title = requisitionDetails?.title ?? '';
          const applicantEmail = getApplicationDetails?.email ?? '';
          const attendees = [...panelists, applicantEmail];
          const attendeesFormatted = attendees.map((email) => ({ email }));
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
                  roundNumber,
                  designation,
                  title,
                  requisitionID,
                  applicationID,
                  hrRecruiterDetails,
                  applicantName,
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
                roundNumber,
                designation,
                applicantName,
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
                  applicantName,
                );
                newMeetLink = newEvent?.hangsOutLink;
                meetId = newEvent?.id;
              } catch (error) {
                await transaction.rollback();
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
                  applicantName,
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
                    roundNumber,
                    designation,
                    title,
                    requisitionID,
                    applicationID,
                    hrRecruiterDetails,
                    applicantName,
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

  return router;
}

export default interview;
