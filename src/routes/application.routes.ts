import { Router, Request, Response, NextFunction } from 'express';
import ApplicationService from '../services/Application.service';
import {
  applicationStatus,
  roles,
  requisitionStatus,
  feedbackStatus,
  candidateStatus,
} from '../utils/constants.utils';
import CandidateService from '../services/Candidate.service';
import InterviewService from '../services/Interview.service';
import RequisitionService from '../services/Requisition.service';
import UserService from '../services/User.service';
import { InterviewAttributes } from '../database/models/Interview.models';
import { IUser } from '../utils/interfaces';
import { sendEmail } from '../utils/sendMail.utils';
import { getHiringMangerMailTemplateOnApplicationAddition } from '../utils/mailTemplates';
import { envConfiguration } from '../configs/env.config';
import {
  applicationUpdateSchema,
  applicationUpdateSchemaForScreenReject,
} from '../validations/application.validations';
import { UserAttributes } from '../database/models/User.models';
import { FeedbackAttributes } from '../database/models/Feedback.models';

function application() {
  const router = Router();
  const applicationService = new ApplicationService();
  const candidateService = new CandidateService();
  const userService = new UserService();
  const interviewService = new InterviewService();
  const requisitionService = new RequisitionService();

  // test done
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, role } = (req as any)?.user ?? {
        email: '',
        role: '',
      };
      if (!email || !role) {
        return res.error(
          'Error in reading email and role',
          null,
          'AP-RO-1',
          500,
        );
      }
      const { requisitionID, candidateID } = req?.body ?? {
        requisitionID: '',
        candidateID: '',
      };
      if (!requisitionID || !candidateID) {
        return res.error('Missing fields', null, 'Bad Request', 400);
      }
      const requisitionDetails =
        await requisitionService.getRequisitionById(requisitionID);
      if (!requisitionDetails) {
        return res.error(
          'Error in fetching requisition details',
          null,
          'AP-RO-2',
          500,
        );
      }
      const isScreeningRequired =
        requisitionDetails?.isScreeningRequired ?? true;
      const applicationStatusForCandidate = isScreeningRequired
        ? applicationStatus?.SCREENING ?? 'SCREENING'
        : applicationStatus?.SCREEN_SELECT ?? 'SCREEN_SELECT';
      // && [...requisitionDetails?.hrRecruiters ?? []].includes(email)
      if (
        role === roles?.HR_RECRUITER &&
        requisitionDetails?.buApprovalStatus === requisitionStatus?.APPROVED &&
        requisitionDetails?.financeApprovalStatus ===
          requisitionStatus?.APPROVED &&
        requisitionDetails?.hrApprovalStatus === requisitionStatus?.APPROVED
      ) {
        let candidateDetails =
          await candidateService.getCandidateDetails(candidateID);
        if (
          !candidateDetails ||
          candidateDetails.candidateStatus === candidateStatus.ACTIVE
        ) {
          return res.error(
            'No candidate details/Candidate is already assigned to a requisition',
            null,
            'AP-RO-3',
            500,
          );
        }
        const {
          name = '',
          phone = {},
          currentCTC = '',
          expectedCTC = '',
          noticePeriod = '',
          resumeFileKey = {},
          skills = '',
          experience = '',
          permanentLocation = '',
          currentLocation = '',
          source = '',
          recruiterRemark = '',
        } = candidateDetails as any;
        const candidateEmail = (candidateDetails as any)?.email ?? '';
        if (!candidateEmail) {
          return res.error(
            'Unable to fetch Candidate email',
            null,
            'AP-RO-4',
            500,
          );
        }
        const duplicateApplication =
          await applicationService.readApplicationsByRequisitionIDAndCandidateID(
            requisitionID,
            candidateID,
          );
        if (duplicateApplication.length !== 0) {
          return res.error(
            'Application already exist with the requisitionID and CandidateID',
            null,
            'AP-RO-41',
          );
        }
        const application = {
          requisitionID: requisitionID,
          interviewRounds: requisitionDetails.interviewRounds,
          candidateID: candidateID,
          name: name,
          email: candidateEmail,
          phone: phone,
          currentCTC: currentCTC,
          expectedCTC: expectedCTC,
          noticePeriod: noticePeriod,
          resumeFileKey: resumeFileKey,
          permanentLocation: permanentLocation,
          currentLocation: currentLocation,
          skills: skills,
          experience: experience,
          applicationStatus: isScreeningRequired
            ? applicationStatus?.SCREENING ?? 'SCREENING'
            : applicationStatus?.SCREEN_SELECT ?? 'SCREEN_SELECT',
          source,
          createdBy: email,
          updatedBy: email,
          recruiterRemark,
        };
        const response = await applicationService.createApplication(
          application as any,
        );
        if (!response) {
          return res.error(
            'Error in creating the application',
            null,
            'AP-RO-5',
            500,
          );
        }
        if (response) {
          await candidateService.updateRequisitionsOfCandidate(
            candidateID,
            requisitionID,
            email,
          );
          // console.log({updatedCandidateDetails})
          // console.log({candidateID,applicationStatusForCandidate,email})
          const updatedCurrentApplication =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              candidateID,
              applicationStatusForCandidate,
              email,
            );
          // console.log({updatedCurrentApplication})
          if (!updatedCurrentApplication) {
            throw Error(
              'Unable to update current application status of candidate',
            );
          }
        }
        if (isScreeningRequired) {
          const hiringManagerEmail =
            requisitionDetails?.hiringManager as string;
          const getHiringMangerName =
            await requisitionService.getDetailsOfHiringManager(
              hiringManagerEmail as string,
            );
          const getHiringManagerRole =
            await userService.readUser(hiringManagerEmail);
          const roleInDBOfHiringManager = getHiringManagerRole?.role ?? '';
          const emailBodyForManager =
            getHiringMangerMailTemplateOnApplicationAddition({
              applicantData: response,
              requisitionTitle: requisitionDetails?.title as string,
              hiringMangerName: getHiringMangerName,
              roleOfHiringManager: roleInDBOfHiringManager,
            });
          const emailSubject = 'New application screening details';
          if (envConfiguration.ENVIRONMENT !== 'development') {
            sendEmail(hiringManagerEmail, emailSubject, emailBodyForManager);
          }
        }
        return res.success('Application created successfully', response, 200);
      } else {
        return res.error(
          'Unauthorized user or requisition not yet approved',
          null,
          'AP-RO-10',
          401,
        );
      }
    } catch (error) {
      next(error);
    }
  });
  // test
  router.patch('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { applicationID, status, dateOfJoining, screenRejectReason } =
        req?.body ?? {
          applicationID: '',
          status: '',
          dateOfJoining: '',
          screenRejectReason: '',
        };
      if (!applicationID || !status) {
        return res.error('Missing Fields', null, 'Bad Request', 400);
      }
      // console.log({dateOfJoining,status,applicationID})
      if (
        [applicationStatus?.OFFERED, applicationStatus?.JOINED].includes(status)
      ) {
        const errorValidation = applicationUpdateSchema.validate(req?.body);
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'CR-POST-1-1',
            400,
          );
        }
      }
      const application =
        await applicationService.readApplication(applicationID);
      if (!application) {
        return res.error(
          'Unable to fetch the application details',
          null,
          'AP-RO-6',
          500,
        );
      }

      const requisitionDetails = await requisitionService.getRequisitionById(
        (application as any)?.requisitionID ?? '',
      );
      if (!requisitionDetails) {
        return res.error(
          'error in reading requisition Details',
          null,
          'AP-RO-7',
          500,
        );
      }
      const hiringManagerEmail = requisitionDetails?.hiringManager ?? '';
      if (!hiringManagerEmail) {
        return res.error('Unable to read hiring manager', null, 'AP-RO-8', 500);
      }
      const hrRecruiterEmailArray = requisitionDetails?.hrRecruiters ?? [];
      // console.log(hrRecruiterEmailArray)
      if (!hrRecruiterEmailArray || hrRecruiterEmailArray?.length == 0) {
        return res.error(
          'Unable to read HR recruiter or HR recruiter may not be assigned',
          null,
          'AP-RO-9',
          500,
        );
      }
      const businessUnit = requisitionDetails?.businessUnit ?? '';
      const buOwnerDetails =
        await requisitionService.getEmailAndNameOfBU(businessUnit);
      // console.log({buOwnerDetails})
      const { email, role } = (req as any)?.user ?? {
        email: '',
        role: '',
      };
      if (!email || !role) {
        return res.error(
          'Unable to read email and role',
          null,
          'AP-ROUTE-20',
          500,
        );
      }
      if (
        email === (buOwnerDetails as UserAttributes)?.email &&
        [applicationStatus?.OFFER_DISCUSSION].includes(status)
      ) {
        if (
          [
            applicationStatus?.SCREENING,
            applicationStatus?.SCREEN_REJECT,
            applicationStatus?.ABSCONDED,
            applicationStatus?.CANCELLED,
            applicationStatus?.DID_NOT_JOIN,
            applicationStatus?.JOINED,
            applicationStatus?.OFFER_DECLINED,
            applicationStatus?.OFFER_DISCUSSION,
            applicationStatus?.REJECT,
            applicationStatus?.OFFERED,
          ].includes(application?.applicationStatus)
        ) {
          return res.error(
            'Application cannot be updated at this state',
            null,
            'AP-PA-9',
            500,
          );
        }
        const feedbacks =
          await interviewService.getAllFeedbacksForApplication(applicationID);
        if (feedbacks.length === 0) {
          if (
            application?.applicationStatus !== applicationStatus?.SCREEN_SELECT
          ) {
            return res.error(
              'Applicant is not selected in screening',
              null,
              'AP-PA-9',
              500,
            );
          }
        }
        // console.log({ feedbacks: JSON.parse(JSON.stringify(feedbacks)) });

        feedbacks.forEach((feedback: FeedbackAttributes) => {
          if (feedback?.feedbackStatus !== feedbackStatus?.APPROVED)
            return res.error(
              'All feedbacks are not yet approved',
              null,
              'AP-PA-10',
              500,
            );
        });
        const updatedApplicationStatus =
          await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
        if (!updatedApplicationStatus) {
          throw Error(
            'Unable to update current application status of candidate',
          );
        }
        await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
          application.candidateID,
          applicationStatus.OFFER_DISCUSSION,
          email,
        );

        return res.success('Updated successfully', null, 200);
      }

      //This is added in case of bu owner or finance or hr head added as hiring manager
      if (
        (role === roles?.HIRING_MANAGER && email === hiringManagerEmail) ||
        (email === hiringManagerEmail &&
          [
            applicationStatus?.SCREEN_SELECT,
            applicationStatus.SCREEN_REJECT,
          ].includes(status))
      ) {
        if (status === applicationStatus.SCREEN_REJECT) {
          const errorValidation =
            applicationUpdateSchemaForScreenReject.validate(req?.body);
          if (errorValidation?.error) {
            const errorData = errorValidation?.error.details.map(
              (detail) => detail.message,
            );
            return res.error(
              'Invalid Input or missing required fields',
              errorData,
              'AP-PATCH-1',
              400,
            );
          }
        }

        if (
          [
            applicationStatus?.SCREEN_SELECT,
            applicationStatus.SCREEN_REJECT,
          ].includes(status) &&
          application?.applicationStatus === applicationStatus?.SCREENING
        ) {
          const updatedApplicationStatus =
            await applicationService.updateApplication(
              applicationID,
              status,
              email,
            );
          if (!updatedApplicationStatus)
            return res.error(
              'Error in updating application',
              null,
              'AP-RO-11',
              500,
            );
          if (
            updatedApplicationStatus &&
            status === applicationStatus.SCREEN_REJECT
          ) {
            await candidateService.updateRequisitionStatusOfCandidateAsPending(
              application.candidateID,
              email,
            );
            await applicationService.updateReasonInScreenReject(
              applicationID,
              screenRejectReason,
              email,
            );
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              applicationStatus.SCREEN_REJECT,
              email,
            );
          }
          // console.log({candidateID:application.candidateID})
          if (status === applicationStatus.SCREEN_SELECT) {
            const updatedCurrentApplication =
              await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
                application.candidateID,
                status,
                email,
              );
            // console.log({updatedCurrentApplication})
            if (!updatedCurrentApplication) {
              throw Error(
                'Unable to update current application status of candidate',
              );
            }
          }

          return res.success('Updated successfully', null, 200);
        } else {
          return res.error('Invalid Status', null, 'AP-RO-12', 400);
        }
      } else if (
        role === roles?.HR_RECRUITER &&
        hrRecruiterEmailArray?.includes(email)
      ) {
        if (
          ([
            applicationStatus?.DID_NOT_JOIN,
            applicationStatus?.JOINED,
          ].includes(status) &&
            application?.applicationStatus === applicationStatus?.OFFERED) ||
          (status === applicationStatus.OFFER_DECLINED &&
            application?.applicationStatus ===
              applicationStatus.OFFER_DISCUSSION)
        ) {
          const updatedApplication = await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
          if (updatedApplication && status === applicationStatus.DID_NOT_JOIN) {
            await candidateService.updateRequisitionStatusOfCandidateAsPending(
              application.candidateID,
              email,
            );
          }
          if (!updatedApplication)
            return res.error(
              'Error in updating Application',
              null,
              'AP-RO-13',
              500,
            );
          if (status === applicationStatus.JOINED) {
            const requisitionId = application?.requisitionID ?? '';
            if (!requisitionId) {
              return res.error(
                'Requisition is id is not provided',
                null,
                'AP-RO-14',
                500,
              );
            }
            const updateRequisition = await requisitionService.closedStatus(
              requisitionId as any,
              requisitionStatus?.CLOSED ?? '',
            );
            if (!updateRequisition) {
              return res.error(
                'Error in updating Requisition',
                null,
                'AP-RO-15',
                500,
              );
            }
            const updateOtherApplicantStatus =
              await applicationService.updateStatusToCloseForRemainingApplicant(
                requisitionId.toString(),
                applicationID,
                email,
              );

            if (!updateOtherApplicantStatus)
              return res.error(
                'Unable to cancel the remaining applicant',
                null,
                'AR-OS-4',
                500,
              );
            const cancellOtherRemainingInterview =
              await interviewService.cancelInterviewWithoutTransaction(
                requisitionId,
              );
            if (!cancellOtherRemainingInterview) {
              return res.error(
                'Unable to cancel the remaining interview',
                null,
                'AR-OS-23',
                500,
              );
            }

            const updateDateOfJoining =
              await applicationService.updateDateOfJoiningInApplicationAndCandidate(
                application.applicationID,
                application.candidateID,
                dateOfJoining,
                email,
              );
            if (!updateDateOfJoining) {
              throw Error('Unable to update date of joining of candidate');
            }
          }
          const updateCurrentApplicationStatusOfCandidate =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              status,
              email,
            );
          if (!updateCurrentApplicationStatusOfCandidate)
            return res.error(
              'Unable to update the current application status of candidate',
              null,
              'AR-OS-5',
              500,
            );

          res.success('Updated successfully', updatedApplication, 200);
        } else if (status === applicationStatus.ABSCONDED) {
          if (application?.applicationStatus === applicationStatus.ABSCONDED) {
            return res.error('Application status is already absconded', null);
          }
          // console.log({applicationID,status})
          await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
          // console.log({updatedApplication})
          await candidateService.updateRequisitionStatusOfCandidateAsPending(
            application.candidateID,
            email,
          );
          // console.log({updatedCandidateDetails})
          const allFeedbacksOfApplication =
            await interviewService.getAllFeedbacksForApplication(applicationID);
          // console.log(allFeedbacksOfApplication.length)
          // console.log({allFeedbacksOfApplication})
          if (allFeedbacksOfApplication.length > 0) {
            for (const feedback of allFeedbacksOfApplication) {
              if (feedback?.feedbackStatus === feedbackStatus.PENDING) {
                await applicationService.updateFeedbackWhenApplicantAbsconds(
                  feedback.feedbackID,
                  'APPLICANT ABSCONDED',
                );
              }
            }
          }
          const updateCurrentApplicationStatusOfCandidate =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              status,
              email,
            );
          // console.log(updateCurrentApplicationStatusOfCandidate)
          if (!updateCurrentApplicationStatusOfCandidate)
            return res.error(
              'Unable to update the current application status of candidate',
              null,
              'AR-OS-5',
              500,
            );
          res.success('Updated successfully', null, 200);
        } else {
          return res.error('Invalid Status', null, 'AP-RO-21 ', 400);
        }
      } else if (role === roles?.HEAD_HR) {
        if (
          status === applicationStatus.OFFERED &&
          application?.applicationStatus === applicationStatus.OFFER_DISCUSSION
        ) {
          const updatedApplication = await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
          if (!updatedApplication)
            return res.error(
              'Error in updating Application',
              null,
              'AP-RO-16',
              500,
            );
          const updatedCurrentApplication =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              status,
              email,
            );
          const updateDateOfJoining =
            await applicationService.updateDateOfJoiningInApplicationAndCandidate(
              application.applicationID,
              application.candidateID,
              dateOfJoining,
              email,
            );
          if (!updateDateOfJoining) {
            throw Error('Unable to update date of joining of candidate');
          }
          // console.log({updatedCurrentApplication})
          if (!updatedCurrentApplication) {
            throw Error(
              'Unable to update current application status of candidate',
            );
          }
          res.success('Updated successfully', null, 200);
        }
        return res.error(
          'Invalid status for current state',
          null,
          'AP-RO-17',
          400,
        );
      } else {
        return res.error('Unauthorized to this route', null, 'AP-RO-19', 401);
      }
    } catch (error) {
      next(error);
    }
  });

  //test done
  router.get(
    '/:applicationID',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };
        if (!role || !email) {
          return res.error('Invalid role and email', null, 'AP-RO-18', 500);
        }
        const applicationId = req?.params?.applicationID ?? '';
        if (!applicationId) {
          return res.error(
            'Parameter application id is missing',
            null,
            'Bad Request',
            400,
          );
        }
        const application =
          await applicationService.readApplication(applicationId);
        // console.log({application})
        if (!application) {
          return res.error('Unable to read application', null, 'AP-RO-19', 500);
        }
        const requisition = await requisitionService.getRequisitionById(
          (application as any)?.requisitionID ?? '',
        );
        if (!requisition) {
          return res.error(
            'Unable to read requisition',
            null,
            'AP-ROU-20',
            500,
          );
        }
        if (role === roles?.BU_OWNER) {
          const businessUnitEmail =
            await requisitionService.getBusinessUnitEmail(
              (requisition as any)?.businessUnit ?? '',
            );
          if (!businessUnitEmail) {
            return res.error(
              'Unable to find the business Unit Email',
              null,
              'AP-RO-21',
              500,
            );
          }
          if (email === businessUnitEmail) {
            return res.success(
              'Application fetched Successfully',
              application,
              200,
            );
          }
        } else if (role === roles?.FINANCE || role === roles?.HEAD_HR) {
          const userDetails = await userService.readUser(email);
          if (!userDetails) {
            return res.error(
              'Unable to fetch the User Details',
              null,
              'AP-RO-22',
              500,
            );
          }
          if (userDetails?.email === email) {
            return res.success(
              'Application fetched Successfully',
              application,
              200,
            );
          }
        } else if (role === roles?.HR_RECRUITER) {
          // && (requisition?.hrRecruiters ?? []).includes(email)
          return res.success(
            'Application fetched successfully',
            application,
            200,
          );
        } else if (
          role === roles?.HIRING_MANAGER &&
          email === requisition?.hiringManager
        ) {
          const requisitionDetails =
            await requisitionService.getRequisitionById(
              (application as any)?.requisitionID ?? '',
            );
          if (!requisitionDetails) {
            return res.error(
              'Unable to read requisition details',
              null,
              'AP-RO-23',
              500,
            );
          }
          if (email === requisitionDetails?.hiringManager) {
            const applicationDetails = {
              applicationId: application?.applicationID ?? '',
              requisitionID: application?.requisitionID ?? '',
              interviewRounds: application?.interviewRounds ?? '',
              candidateID: application?.candidateID ?? '',
              name: application?.name ?? '',
              email: application?.email ?? '',
              phone: application?.phone ?? '',
              resumeFileKey: application?.resumeFileKey ?? '',
              applicationStatus: application?.applicationStatus ?? '',
              source: application?.source ?? '',
              recruiterRemark: application?.recruiterRemark ?? null,
              dateOfJoining: application?.dateOfJoining ?? null,
              createdBy: application?.createdBy ?? '',
              updatedBy: application?.updatedBy ?? '',
            };
            return res.success(
              'Application fetched successfully',
              applicationDetails,
              200,
            );
          }
        } else if (role === roles.PANELIST) {
          const feedbackDetails = await interviewService.getFeedbackPending(
            (application as any)?.applicationID ?? '',
          );
          if (!feedbackDetails) {
            return res.error(
              'Error in Reading the feedback details of this application',
              null,
              'AP-RO-24',
              500,
            );
          }
          const interviewDetails = await interviewService.getInterviewById(
            (feedbackDetails as any)?.interviewID ?? '',
          );
          if (!interviewDetails) {
            return res.error(
              'Unable to read interview details',
              null,
              'AP-RO-25',
              500,
            );
          }
          if ((interviewDetails?.interviewers ?? []).includes(email)) {
            const requisitionDetails =
              await requisitionService.getRequisitionById(
                (application as any)?.requisitionID ?? '',
              );
            if (!requisitionDetails) {
              return res.error(
                'Unable to read requisition Details',
                null,
                'AP-RO-26',
                500,
              );
            }
            const data = {
              resumeFileKey: application?.resumeFileKey ?? '',
              jobDescriptionFileKey:
                requisitionDetails?.jobDescriptionFileKey ?? '',
            };
            return res.success('Application fetched successfully', data, 200);
          }
        } else {
          return res.error(
            'You are a unauthorized Person to access this route',
            null,
            'AP-RO-27',
            401,
          );
        }
      } catch (error) {
        next(error);
      }
    },
  );
  // test done
  router.get(
    '/:applicationID/interviews',
    async (req: Request, res: Response, next: NextFunction) => {
      const { email = '', role = '' } = (req as any)?.user;
      try {
        const applicationId = req?.params?.applicationID ?? '';
        if (!applicationId) {
          return res.error('id is not provided', null, 'AP-RO-28', 400);
        }
        const applicationDetails =
          await applicationService.readApplication(applicationId);
        if (!applicationDetails) {
          return res.error(
            'Unable to fetch the application details',
            null,
            'AP-RO-29',
            500,
          );
        }
        const requisitionDetails = await requisitionService.getRequisitionById(
          applicationDetails?.requisitionID as any,
        );
        if (!requisitionDetails) {
          return res.error(
            'Unable to fetch the requisition details',
            null,
            'AP-RO-30',
            500,
          );
        }
        // && (requisitionDetails?.hrRecruiters ?? []).includes(email)
        if (
          role === roles?.HIRING_MANAGER ||
          role === roles?.HR_RECRUITER ||
          role === roles.HEAD_HR ||
          role === roles.FINANCE
        ) {
          const interviews =
            await interviewService.readApplicationById(applicationId);
          if (!interviews) {
            return res.error('Unable to read interview', null, 'AP-RO-31', 500);
          }
          let interviewsDetails: any[] = [];
          for (const interview of interviews as InterviewAttributes[]) {
            const feedbackDetails: any =
              await interviewService.readFeedbackByInterviewId(
                interview.interviewID as any,
              );
            let status = '';
            if (
              !feedbackDetails ||
              Object.keys(feedbackDetails ?? {}).length === 0
            ) {
              status = feedbackStatus.PENDING;
            } else {
              status = feedbackDetails.feedbackStatus as any;
            }
            const interviewDetails = {
              ...(feedbackDetails ?? {}),
              feedbackUpdatedBy: feedbackDetails?.updatedBy ?? '',
              requisitionID: interview.requisitionID,
              interviewID: interview.interviewID,
              applicationID: interview.applicationID,
              roundName: interview.roundName,
              roundNumber: interview.roundNumber,
              interviewStartTime: interview.interviewStartTime,
              interviewEndTime: interview.interviewEndTime,
              date: interview.date,
              interviewLink: interview.interviewLink,
              isVirtualInterview: interview?.isVirtualInterview ?? true,
              eventID: interview?.googleMeetEventId ?? null,
              interviewers: interview.interviewers,
              createdBy: interview.createdBy,
              updatedBy: interview.updatedBy,
              createdAt: interview.createdAt,
              feedbackStatus: status,
            };
            interviewsDetails.push(interviewDetails);
          }
          return res.success(
            'Interviews fetched successfully',
            interviewsDetails,
            200,
          );
        } else {
          return res.error(
            'Unauthorized to access this route',
            null,
            'AP-RO-33',
            401,
          );
        }
      } catch (error) {
        next(error);
      }
    },
  );
  router.patch(
    '/offerStatus',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: IUser = (req?.user ?? {}) as IUser;
        const applicationID: string = req?.body.applicationID ?? '';
        const statusToBeUpdated = req?.body?.applicationStatus ?? '';
        const requisitionID = req?.body?.requisitionID ?? '';

        if (![roles.HEAD_HR, roles.HR_RECRUITER].includes(user?.role ?? ''))
          return res.error(
            'Unauthorized to access this feature',
            null,
            'AR-OS-1',
            401,
          );
        const applicationDetails =
          await applicationService.readApplication(applicationID);
        if (!applicationDetails) throw Error('Unable to find the application');
        const currentApplicationStatus =
          applicationDetails?.applicationStatus ?? applicationStatus.SCREENING;
        if (
          ![
            applicationStatus.OFFERED,
            applicationStatus.OFFER_DISCUSSION,
          ].includes(currentApplicationStatus)
        )
          throw Error(
            'Current application status is not valid for this operation',
          );
        if (roles.HR_RECRUITER) {
          if (
            (statusToBeUpdated === applicationStatus.OFFER_DECLINED &&
              currentApplicationStatus ===
                applicationStatus.OFFER_DISCUSSION) ||
            ([
              applicationStatus.DID_NOT_JOIN,
              applicationStatus.JOINED,
            ].includes(statusToBeUpdated) &&
              currentApplicationStatus === applicationStatus.OFFERED)
          ) {
            const updateApplicationResponse =
              await applicationService.updateApplication(
                applicationID,
                statusToBeUpdated,
                user.email,
              );
            if (!updateApplicationResponse)
              return res.error(
                'Unable to update application status',
                null,
                'AR-OS-2',
                500,
              );
            if (currentApplicationStatus === applicationStatus.JOINED) {
              //update requisition status
              const updateRequisitionResponse =
                await requisitionService.closedStatus(
                  requisitionID,
                  requisitionStatus.CLOSED,
                );
              if (!updateRequisitionResponse)
                return res.error(
                  'Unable to close the requisition',
                  null,
                  'AR-OS-3',
                  500,
                );
              const updateOtherApplicantStatus =
                await applicationService.updateStatusToCloseForRemainingApplicant(
                  requisitionID.toString(),
                  applicationID,
                  user.email,
                );
              if (!updateOtherApplicantStatus)
                return res.error(
                  'Unable to cancel the remaining applicant',
                  null,
                  'AR-OS-4',
                  500,
                );
              const cancellOtherRemainingInterview =
                await interviewService.cancelInterviewWithoutTransaction(
                  requisitionID,
                );
              if (!cancellOtherRemainingInterview) {
                return res.error(
                  'Unable to cancel the remaining interview',
                  null,
                  'AR-OS-24',
                  500,
                );
              }
            }
            return res.success(
              'Successfully updated the application details',
              updateApplicationResponse,
              200,
            );
          }
        } else {
          if (
            currentApplicationStatus === applicationStatus.OFFER_DISCUSSION &&
            statusToBeUpdated === applicationStatus.OFFERED
          ) {
            const updateApplicationResponse =
              await applicationService.updateApplication(
                applicationID,
                statusToBeUpdated,
                user.email,
              );
            if (!updateApplicationResponse)
              return res.error(
                'Unable to update application status',
                null,
                'AR-OS-4',
                500,
              );
            return res.success(
              'Successfully updated the application details',
              updateApplicationResponse,
              200,
            );
          }
        }
      } catch (error) {
        next(error);
      }
    },
  );
  router.patch(
    '/newInterviewRound',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };
        if (role !== roles.HR_RECRUITER) {
          return res.error(
            'Unauthorized to access this feature',
            null,
            'AR-OS-1',
            401,
          );
        }
        const applicationID: string = req?.body.applicationID ?? '';
        const newInterviewRoundName: string =
          req?.body.newInterviewRoundName ?? '';
        const application =
          await applicationService.readApplication(applicationID);
        if (!application) {
          return res.error('Unable to read application', null, 'AP-RO-19', 500);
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
          ].includes(application?.applicationStatus)
        ) {
          return res.error(
            'Unable to add new interview rounds at this stage',
            null,
            'AP-RO-20',
            500,
          );
        }

        const response = await applicationService.updateInterviewRounds(
          applicationID,
          newInterviewRoundName,
          email,
        );
        if (response) {
          return res.success(
            'Successfully Updated the interview rounds for Application',
            response,
            200,
          );
        }
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default application;
