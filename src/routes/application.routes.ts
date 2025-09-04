import { NextFunction, Request, Response, Router } from 'express';
import ApplicationService from '../services/Application.service';

import {
  IOfferStatusMessage,
  offerDetailsAttributes,
} from 'database/models/Application.models';
import { DateOnlyDataType } from 'sequelize';
import { envConfiguration } from '../configs/env.config';
import { FeedbackAttributes } from '../database/models/Feedback.models';
import { InterviewAttributes } from '../database/models/Interview.models';
import { UserAttributes } from '../database/models/User.models';
import CandidateService from '../services/Candidate.service';
import InterviewService from '../services/Interview.service';
import RequisitionService from '../services/Requisition.service';
import UserService from '../services/User.service';
import {
  APPLICANT_ABSCONDED,
  applicationStatus,
  BU_OFFER_VERIFICATION_SUBJECT,
  candidateStatus,
  feedbackStatus,
  OFFER_STATUS,
  requisitionStatus,
  roles,
  ROUND_REJECT_REGEX,
  ROUND_SCHEDULED_REGEX,
  ROUND_SELECTED_REGEX,
  SCREENING_QUESTION_EMAIL_SUBJECT,
  VLSI_VERTICALS,
  YTS_REGEX,
} from '../utils/constants.utils';
import {
  generateOtp,
  generateTextForFeedbackReport,
  getStatusNumberFromRoundNumber,
} from '../utils/functions.utils';
import {
  generateCandidateScreeningEmailTemplate,
  getHiringMangerMailTemplateOnApplicationAddition,
  getTemplateForBUOfferApproval,
  getTemplateForTaHeadOfferApproval,
} from '../utils/mailTemplates';
import {
  sendApprovalEmailToStakeHolders,
  sendEmail,
  sendEmailWithCc,
} from '../utils/sendMail.utils';
import {
  applicationMoveSchema,
  applicationOfferDiscussionSchema,
  applicationOfferUpdateSchema,
  applicationScreenSelectSchema,
  applicationUpdateSchema,
  applicationUpdateSchemaForAbscondState,
  applicationUpdateSchemaForScreenReject,
  buOfferedSchema,
  buRejectSchema,
  offerStatusUpdateSchema,
  taRejectSchema,
  taSelectSchema,
  updateDateOfJoiningSchema,
} from '../validations/application.validations';
import { getS3DocumentURL, uploadFileToCloud } from '../utils/aws.utils';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
const { sequelize } = require('../../models/index');

function application() {
  const router = Router();
  const applicationService = new ApplicationService();
  const candidateService = new CandidateService();
  const userService = new UserService();
  const interviewService = new InterviewService();
  const requisitionService = new RequisitionService();
  const requisitionRepository = new RequisitionRepository();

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
        ? applicationStatus.SCREENING
        : applicationStatus.SCREEN_SELECT;
      if (
        [
          roles.HR_RECRUITER,
          roles.BU_OWNER,
          roles.HEAD_HR,
          roles.FINANCE,
          roles.ADMIN,
          roles.BU_TA_HEAD,
        ].includes(role) &&
        requisitionDetails?.buApprovalStatus === requisitionStatus?.APPROVED &&
        requisitionDetails?.financeApprovalStatus ===
          requisitionStatus?.APPROVED &&
        requisitionDetails?.hrApprovalStatus === requisitionStatus?.APPROVED
      ) {
        const assignedHrRecruiters = requisitionDetails?.hrRecruiters ?? [];

        const allAllowedRecruiters: string[] = [...assignedHrRecruiters];
        for (const hrRecruiter of assignedHrRecruiters) {
          //get managers of the recruiter
          const manager = await userService.findManagerOfUser(hrRecruiter);
          if (manager) allAllowedRecruiters.push(manager);
        }
        if (
          role === roles.HR_RECRUITER &&
          !allAllowedRecruiters.includes(email)
        ) {
          return res.error(
            'Recruiter is not assigned in the requisition',
            null,
            'AP-RO-9',
            500,
          );
        }
        if (role === roles.BU_OWNER) {
          const businessUnitsOfRequestedUser =
            await requisitionService.getBuNamesByEmail(email);
          const businessUnitsOfUser = businessUnitsOfRequestedUser.map(
            (buObject) => {
              return buObject?.businessUnit ?? '';
            },
          );
          if (
            !businessUnitsOfUser.includes(
              requisitionDetails?.businessUnit ?? '',
            )
          ) {
            return res.error('Invalid Bu Owner', null, 'AP-RO-12', 500);
          }
        }
        if (role === roles.BU_TA_HEAD) {
          const businessUnitsOfRequestedUser =
            await requisitionService.getBuNamesByEmailForTAHead(email);
          const businessUnitsOfUser = businessUnitsOfRequestedUser.map(
            (buObject) => {
              return buObject?.businessUnit ?? '';
            },
          );
          if (
            !businessUnitsOfUser.includes(
              requisitionDetails?.businessUnit ?? '',
            )
          ) {
            return res.error(
              'Invalid Business unit for the user',
              null,
              'AP-RO-18',
              500,
            );
          }
        }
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
          phone = null,
          currentCTC = '',
          expectedCTC = '',
          noticePeriod = '',
          resumeFileKey = {},
          skills = '',
          experience = '',
          preferredLocation = '',
          currentLocation = '',
          source = '',
          recruiterRemark = '',
          conversationalRecruiterRemark = [],
          countryCode = '',
          relevantExperience = null,
          referredBy = null,
          currentCompany = null,
          tags = [],
          degree = null,
          specialization = null,
        } = candidateDetails as any;
        const candidateEmail = (candidateDetails as any)?.email ?? '';
        const candidateOwner = candidateDetails.owner ?? '';
        if (role === roles.HR_RECRUITER && candidateOwner !== email) {
          return res.error('Invalid candidate owner', null, 'AP-PO-3', 500);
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
        const businessUnit = requisitionDetails.businessUnit ?? null;
        const vertical = requisitionDetails?.vertical ?? null;
        let otp = null;
        if (
          ['VLSI'].includes(businessUnit as string) &&
          [VLSI_VERTICALS.DV].includes(vertical as string) &&
          isScreeningRequired === false
        ) {
          otp = generateOtp();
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
          preferredLocation: preferredLocation,
          currentLocation: currentLocation,
          skills: skills,
          experience: experience,
          isInternalSourcing: true,
          applicationStatus: isScreeningRequired
            ? applicationStatus.SCREENING
            : applicationStatus.SCREEN_SELECT,
          source,
          createdBy: email,
          updatedBy: email,
          owner: email,
          recruiterRemark,
          conversationalRecruiterRemark,
          countryCode: countryCode,
          relevantExperience,
          referredBy: referredBy,
          currentCompany,
          businessUnit,
          vertical,
          otp,
          tags: !tags ? [] : tags,
          degree,
          specialization,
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
          await candidateService.updateBusinessUnitAndVerticalInCandidate(
            candidateID,
            businessUnit,
            vertical,
            email,
          );
          await candidateService.updateCurrentApplicationIdOfCandidate(
            candidateID as number,
            response.applicationID,
            email,
          );
          await candidateService.updateOfferStatusMessagesToEmptyArray(
            candidateID,
            email,
          );
          await candidateService.updateOfferStatusToNull(candidateID, email);
          const updatedCurrentApplication =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              candidateID,
              applicationStatusForCandidate,
              email,
            );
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
              businessUnit: requisitionDetails?.businessUnit as string,
            });
          const emailSubject = 'New application screening details';
          if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
            sendEmail(hiringManagerEmail, emailSubject, emailBodyForManager);
          }
        }

        if (
          envConfiguration.IS_ALLOWED_TO_SEND_EMAIL &&
          response.email &&
          ['VLSI'].includes(businessUnit as string) &&
          [VLSI_VERTICALS.DV].includes(vertical as string) &&
          isScreeningRequired === false
        ) {
          const emailTemplateForCandidate =
            generateCandidateScreeningEmailTemplate(
              response?.name ?? 'Candidate',
              response?.applicationID ?? '',
              otp as string,
              envConfiguration?.DV_SCREENING_FORM_LINK ?? '--',
            );
          sendEmailWithCc(
            response?.email ?? '',
            response?.owner ?? '',
            SCREENING_QUESTION_EMAIL_SUBJECT,
            emailTemplateForCandidate,
          );
          const data =
            await applicationService.updateIsQuestionnaireEmailSentAsTrue(
              response?.applicationID ?? '',
            );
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
  // all application statuses are updated here
  router.patch('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { role, email } = (req as any)?.user ?? {
        role: '',
        email: '',
      };
      const {
        applicationID,
        status,
        dateOfJoining,
        joiningLocation,
        screenRejectReason,
        abscondReason,
        buRejectReason,
        buRemarks,
        screenSelectReason,
        taRemarks,
        taRejectReason,
      } = req?.body ?? {
        applicationID: '',
        status: '',
        dateOfJoining: '',
        joiningLocation: '',
        screenRejectReason: '',
        buRejectReason: '',
        abscondReason: '',
        buRemarks: '',
        screenSelectReason: null,
        taRejectReason: '',
        taRemarks: '',
      };
      if (!applicationID || !status) {
        const missingFields: Record<string, string> = {};
        !applicationID
          ? (missingFields['applicationID'] = 'required')
          : (missingFields['status'] = 'required');
        return res.error('Missing Fields', missingFields, 'Bad Request', 400);
      }
      if ([applicationStatus?.JOINED].includes(status)) {
        const errorValidation = applicationUpdateSchema.validate(req?.body);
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
      if ([applicationStatus?.SCREEN_SELECT].includes(status)) {
        const errorValidation = applicationScreenSelectSchema.validate(
          req?.body,
        );
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-PATCH-35',
            400,
          );
        }
      }
      if ([applicationStatus?.TA_OFFER_APPROVED].includes(status)) {
        const errorValidation = taSelectSchema.validate(req?.body);
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-PATCH-38',
            400,
          );
        }
      }
      if ([applicationStatus?.TA_OFFER_REJECTED].includes(status)) {
        const errorValidation = taRejectSchema.validate(req?.body);
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-PATCH-39',
            400,
          );
        }
      }
      if ([applicationStatus?.BU_REJECT].includes(status)) {
        const errorValidation = buRejectSchema.validate(req?.body);
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-PATCH-2',
            400,
          );
        }
      }
      if ([applicationStatus?.OFFERED].includes(status)) {
        const errorValidation = buOfferedSchema.validate(req?.body);
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-PATCH-29',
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
          'AP-PATCH-3',
          500,
        );
      }
      if (application.isTechnicalHold) {
        throw new Error('Application is in technical hold');
      }
      const requisitionID = application.requisitionID;
      const candidateID = application.candidateID;
      const previousState = application.applicationStatus;
      const name = application.name;
      const applicationOwner = application.owner as string;
      const requisitionDetails = await requisitionService.getRequisitionById(
        (application as any)?.requisitionID ?? '',
      );
      const candidateDetails = await candidateService.readByID(candidateID);
      if (!requisitionDetails) {
        return res.error(
          'error in reading requisition Details',
          null,
          'AP-PATCH-4',
          500,
        );
      }
      const screeners = requisitionDetails?.screeners ?? [];
      const hiringManagerEmail = requisitionDetails?.hiringManager ?? '';
      if (!hiringManagerEmail) {
        return res.error(
          'Unable to read hiring manager',
          null,
          'AP-PATCH-5',
          500,
        );
      }

      const hrRecruiterEmailArray = requisitionDetails?.hrRecruiters ?? [];

      // const allAllowedRecruiters: string[] = [...hrRecruiterEmailArray];
      // for (const hrRecruiter of hrRecruiterEmailArray) {
      //   //get managers of the recruiter
      //   const manager = await userService.findManagerOfUser(hrRecruiter);
      //   if (manager)
      //     allAllowedRecruiters.push(manager);
      // }

      const allowedRecruiters: string[] = [applicationOwner];
      const managerOfApplicationOwner =
        await userService.findManagerOfUser(applicationOwner);
      if (managerOfApplicationOwner) {
        allowedRecruiters.push(managerOfApplicationOwner);
      }

      const businessUnit = requisitionDetails?.businessUnit ?? '';
      const vertical = requisitionDetails?.vertical ?? '';
      const isScreeningRequired =
        requisitionDetails?.isScreeningRequired ?? true;
      const buOwnerDetails =
        await requisitionService.getEmailAndNameOfBU(businessUnit);
      if (!email || !role) {
        return res.error(
          'Unable to read email and role',
          null,
          'AP-PATCH-6',
          500,
        );
      }
      const buTaHeadDetails =
        await requisitionService.getTaHeadEmailAndNameOfBU(businessUnit);
      if (!email || !role) {
        return res.error(
          'Unable to read email and role',
          null,
          'AP-PATCH-61',
          500,
        );
      }
      if (
        ((buOwnerDetails as UserAttributes)?.email?.includes(email) ||
          role === roles.ADMIN) &&
        [applicationStatus.OFFERED, applicationStatus.BU_REJECT].includes(
          status,
        )
      ) {
        if (
          status === applicationStatus.OFFERED &&
          application?.applicationStatus === applicationStatus.TA_OFFER_APPROVED
        ) {
          const updatedApplication = await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
          await applicationService.updateOfferStatusToOne(applicationID, email);
          await candidateService.updateOfferStatusToOne(
            application.candidateID,
            email,
          );
          if (!updatedApplication)
            return res.error(
              'Error in updating Application',
              null,
              'AP-PATCH-7',
              500,
            );
          const updatedCurrentApplication =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              status,
              email,
            );
          if (!updatedCurrentApplication) {
            throw Error(
              'Unable to update current application status of candidate',
            );
          }
          const updatedOfferRemarks =
            await applicationService.updateOfferRemarksInOffer(
              applicationID,
              buRemarks,
              email,
            );
          if (!updatedOfferRemarks) {
            throw Error('Unable to update remarks in offer of application');
          }
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            status,
          );
          //send mail to HR head finance
          if (
            envConfiguration.IS_ALLOWED_TO_SEND_EMAIL &&
            status === applicationStatus.OFFERED
          ) {
            try {
              const getHRAndFinanceEmail = await userService.getUsersByRoles(
                [roles.HEAD_HR],
                ['email'],
              );
              const parsedEmail = getHRAndFinanceEmail.map(
                (userObject: any) =>
                  JSON.parse(JSON.stringify(userObject)).email,
              );
              const userEmail = email;
              const allStakeHolderEmail = [...parsedEmail, hiringManagerEmail];
              const finalEmailListForMailing = allStakeHolderEmail.filter(
                (email) => email !== userEmail,
              );
              const businessUnit = requisitionDetails?.businessUnit ?? '';
              const applicationDetails = {
                ...JSON.parse(JSON.stringify(application)),
              };
              const { offerDetails } = JSON.parse(
                JSON.stringify(
                  await applicationService.getOfferDetails(applicationID),
                ),
              );
              const applicantData = {
                ...applicationDetails,
                ...(offerDetails ?? {}),
                businessUnit,
              };
              sendApprovalEmailToStakeHolders(
                finalEmailListForMailing,
                applicantData,
                applicantData.requisitionID,
                userEmail,
                hiringManagerEmail,
              );
            } catch (error) {
              return res.success(
                'Updated successfully. Automatic mail trigger failed',
                null,
                200,
              );
            }
          }
          res.success('Updated successfully', null, 200);
        } else if (
          status === applicationStatus?.BU_REJECT &&
          application?.applicationStatus ===
            applicationStatus?.TA_OFFER_APPROVED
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
              'AP-PATCH-8',
              500,
            );
          const updatedBuApplicationStatus =
            await applicationService.updateReasonInBUReject(
              applicationID,
              buRejectReason,
              email,
            );
          if (!updatedBuApplicationStatus)
            return res.error(
              'Error in updating Application',
              null,
              'AP-PATCH-9',
              500,
            );
          const updatedCurrentApplication =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              status,
              email,
            );

          if (!updatedCurrentApplication) {
            throw Error(
              'Unable to update current application status of candidate',
            );
          }
          const updateDateOfJoiningToNull =
            await applicationService.updateDateOfJoiningInCandidate(
              application.candidateID,
              null,
              email,
            );
          if (!updateDateOfJoiningToNull) {
            throw Error('Unable to update date of joining of candidate');
          }
          const updateJoiningLocation =
            await applicationService.updateJoiningLocationInCandidate(
              application.candidateID,
              null,
              email,
            );
          if (!updateJoiningLocation) {
            throw Error('Unable to update joining location of candidate');
          }
          await candidateService.updateRequisitionStatusOfCandidateAsPending(
            application.candidateID,
            email,
          );
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            status,
          );
          res.success('Updated successfully', null, 200);
        } else {
          return res.error('Invalid Status', null, 'AP-PATCH-10', 400);
        }
      }

      if (
        [
          applicationStatus.TA_OFFER_APPROVED,
          applicationStatus.TA_OFFER_REJECTED,
        ].includes(status) &&
        application?.applicationStatus === applicationStatus.OFFER_DISCUSSION &&
        [roles.HEAD_HR, roles.ADMIN].includes(role)
      ) {
        //update application status and current application status
        //update the TA reason for select/reject in application
        if (status === applicationStatus.TA_OFFER_APPROVED) {
          //check for head hr email to be in bu owner email. if yes then update the status directly to offered and donot send email to bu owners.
          // buOwnerDetails.email
          if (buOwnerDetails.email.includes(email)) {
            //change the status to offered
            const updatedApplication =
              await applicationService.updateApplication(
                applicationID,
                applicationStatus.OFFERED,
                email,
              );
            await applicationService.updateOfferStatusToOne(
              applicationID,
              email,
            );
            await candidateService.updateOfferStatusToOne(
              application.candidateID,
              email,
            );
            if (!updatedApplication)
              return res.error(
                'Error in updating Application',
                null,
                'AP-PATCH-7',
                500,
              );
            const updatedCurrentApplication =
              await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
                application.candidateID,
                applicationStatus.OFFERED,
                email,
              );
            if (!updatedCurrentApplication) {
              throw Error(
                'Unable to update current application status of candidate',
              );
            }
            // const updatedOfferRemarks =
            //   await applicationService.updateOfferRemarksInOffer(
            //     applicationID,
            //     buRemarks,
            //     email,
            //   );
            // if (!updatedOfferRemarks) {
            //   throw Error('Unable to update remarks in offer of application');
            // }
            applicationService.sendEmailOnStatusChange(
              applicationOwner,
              candidateID,
              applicationID,
              name,
              requisitionID,
              previousState,
              applicationStatus.OFFERED,
            );
            //send mail to HR head finance
            if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
              try {
                const getHRAndFinanceEmail = await userService.getUsersByRoles(
                  [roles.HEAD_HR],
                  ['email'],
                );
                const parsedEmail = getHRAndFinanceEmail.map(
                  (userObject: any) =>
                    JSON.parse(JSON.stringify(userObject)).email,
                );
                const userEmail = email;
                const allStakeHolderEmail = [
                  ...parsedEmail,
                  hiringManagerEmail,
                ];
                const finalEmailListForMailing = allStakeHolderEmail.filter(
                  (email) => email !== userEmail,
                );
                const businessUnit = requisitionDetails?.businessUnit ?? '';
                const applicationDetails = {
                  ...JSON.parse(JSON.stringify(application)),
                };
                const { offerDetails } = JSON.parse(
                  JSON.stringify(
                    await applicationService.getOfferDetails(applicationID),
                  ),
                );
                const applicantData = {
                  ...applicationDetails,
                  ...(offerDetails ?? {}),
                  businessUnit,
                };
                sendApprovalEmailToStakeHolders(
                  finalEmailListForMailing,
                  applicantData,
                  applicantData.requisitionID,
                  userEmail,
                  hiringManagerEmail,
                );
              } catch (error) {
                return res.success(
                  'Updated successfully. Automatic mail trigger failed',
                  null,
                  200,
                );
              }
            }
          } else {
            const updatedApplication =
              await applicationService.updateApplication(
                applicationID,
                status,
                email,
              );

            if (!updatedApplication)
              return res.error(
                'Error in updating Application',
                null,
                'AP-PATCH-40',
                500,
              );

            const updatedCurrentApplication =
              await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
                application.candidateID,
                status,
                email,
              );

            if (!updatedCurrentApplication) {
              throw Error(
                'Unable to update current application status of candidate',
              );
            }
            //add taRemarks in offerDetails

            const updateTaSelectReason =
              await applicationService.updateTaRemarksInOffer(
                applicationID,
                taRemarks,
                email,
              );
            if (!updateTaSelectReason) {
              throw Error('Unable to update remarks in offer of application');
            }

            ////send the email to the bu owners for offer approval
            const { offerDetails } =
              await applicationService.getOfferForApplication(applicationID);
            const dateOfJoining =
              await applicationService.getDateOfJoining(applicationID);
            const applicantData = {
              ...offerDetails,
              applicationID,
              dateOfJoining: dateOfJoining,
            };
            const createdBy = email;
            if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
              buOwnerDetails.email.forEach((email: string) => {
                const generateBuApprovalEmailTemplate =
                  getTemplateForBUOfferApproval({
                    applicantData,
                    createdBy,
                    requisitionID,
                  });
                sendEmail(
                  email,
                  BU_OFFER_VERIFICATION_SUBJECT,
                  generateBuApprovalEmailTemplate,
                );
              });
            }
            applicationService.sendEmailOnStatusChange(
              applicationOwner,
              candidateID,
              applicationID,
              name,
              requisitionID,
              previousState,
              status,
            );
          }
          return res.success('Updated successfully', null, 200);
        } else if (status === applicationStatus.TA_OFFER_REJECTED) {
          const updatedApplication = await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
          if (!updatedApplication)
            return res.error(
              'Error in updating Application',
              null,
              'AP-PATCH-41',
              500,
            );

          const updatedCurrentApplication =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              status,
              email,
            );

          if (!updatedCurrentApplication) {
            throw Error(
              'Unable to update current application status of candidate',
            );
          }

          const updateTaRejectReason =
            await applicationService.updateReasonInTaReject(
              applicationID,
              taRejectReason,
              email,
            );
          if (!updateTaRejectReason)
            return res.error(
              'Error in updating Application',
              null,
              'AP-PATCH-42',
              500,
            );
          const updateDateOfJoiningToNull =
            await applicationService.updateDateOfJoiningInCandidate(
              application.candidateID,
              null,
              email,
            );
          if (!updateDateOfJoiningToNull) {
            throw Error('Unable to update date of joining of candidate');
          }
          const updateJoiningLocation =
            await applicationService.updateJoiningLocationInCandidate(
              application.candidateID,
              null,
              email,
            );
          if (!updateJoiningLocation) {
            throw Error('Unable to update joining location of candidate');
          }
          await candidateService.updateRequisitionStatusOfCandidateAsPending(
            application.candidateID,
            email,
          );
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            status,
          );

          return res.success('Updated successfully', null, 200);
        } else {
          return res.error('Invalid Status', null, 'AP-PATCH-43', 400);
        }
      }

      //This is added in case of bu owner or finance or hr head added as hiring manager
      if (
        (role === roles.ADMIN &&
          [
            applicationStatus?.SCREEN_SELECT,
            applicationStatus.SCREEN_REJECT,
            applicationStatus.SCREEN_HOLD,
          ].includes(status)) ||
        (role === roles?.HIRING_MANAGER && email === hiringManagerEmail) ||
        (email === hiringManagerEmail &&
          [
            applicationStatus?.SCREEN_SELECT,
            applicationStatus.SCREEN_REJECT,
          ].includes(status)) ||
        ((screeners as string[]).includes(email) &&
          [
            applicationStatus?.SCREEN_SELECT,
            applicationStatus.SCREEN_REJECT,
          ].includes(status)) ||
        ((buOwnerDetails as UserAttributes)?.email?.includes(email) &&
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
              'AP-PATCH-11',
              400,
            );
          }
        }

        if (
          [
            applicationStatus.SCREEN_SELECT,
            applicationStatus.SCREEN_REJECT,
            applicationStatus.SCREEN_HOLD,
          ].includes(status) &&
          [applicationStatus.SCREENING, applicationStatus.SCREEN_HOLD].includes(
            application?.applicationStatus,
          )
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
              'AP-PATCH-12',
              500,
            );
          await applicationService.updateScreenedByInApplications(
            applicationID,
            email,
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
          if (status === applicationStatus.SCREEN_SELECT) {
            const updatedCurrentApplication =
              await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
                application.candidateID,
                status,
                email,
              );

            if (!updatedCurrentApplication) {
              throw Error(
                'Unable to update current application status of candidate',
              );
            }
            //update reason in screen_select here

            await applicationService.updateReasonInScreenSelect(
              applicationID,
              screenSelectReason,
              email,
            );
            //check for vlsi and dv then proceed
            if (
              envConfiguration.IS_ALLOWED_TO_SEND_EMAIL &&
              application.email &&
              ['VLSI'].includes(businessUnit as string) &&
              [VLSI_VERTICALS.DV].includes(vertical as string) &&
              isScreeningRequired === true
            ) {
              //check isQuestionnaireEmailSent send emails to candidate for screening questionnaire
              const isQuestionnaireEmailSent =
                await applicationService.checkIsQuestionnaireEmailSent(
                  applicationID,
                );
              if (!isQuestionnaireEmailSent) {
                const otp = generateOtp();
                //update the otp in application
                const updateOtpInApplication =
                  await applicationService.updateOtpInApplication(
                    applicationID,
                    otp,
                  );

                const emailTemplateForCandidate =
                  generateCandidateScreeningEmailTemplate(
                    application?.name ?? 'Candidate',
                    application?.applicationID ?? '',
                    otp as string,
                    envConfiguration?.DV_SCREENING_FORM_LINK ?? '--',
                  );
                sendEmailWithCc(
                  application?.email ?? '',
                  application?.owner ?? '',
                  SCREENING_QUESTION_EMAIL_SUBJECT,
                  emailTemplateForCandidate,
                );

                const updateIsQuestionnaireEmailSentAsTrue =
                  await applicationService.updateIsQuestionnaireEmailSentAsTrue(
                    applicationID,
                  );
              }
            }
          }
          if (status === applicationStatus.SCREEN_HOLD) {
            const updatedCurrentApplication =
              await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
                application.candidateID,
                applicationStatus.SCREEN_HOLD,
                email,
              );
            if (!updatedCurrentApplication) {
              throw Error(
                'Unable to update current application status of candidate',
              );
            }
          }
          if (status === applicationStatus.SCREEN_SELECT) {
            applicationService.sendEmailOnStatusChangeForScreenSelect(
              applicationOwner,
              candidateID,
              applicationID,
              name,
              requisitionID,
              previousState,
              status,
              screenSelectReason ?? null,
            );
          } else {
            applicationService.sendEmailOnStatusChange(
              applicationOwner,
              candidateID,
              applicationID,
              name,
              requisitionID,
              previousState,
              status,
              status === applicationStatus.SCREEN_REJECT
                ? screenRejectReason
                : null,
            );
          }
          return res.success('Updated successfully', null, 200);
        } else {
          return res.error('Invalid Status', null, 'AP-PATCH-13', 400);
        }
      } else if (
        ((role === roles?.HR_RECRUITER && allowedRecruiters?.includes(email)) ||
          role === roles.ADMIN ||
          buTaHeadDetails.email.includes(email) ||
          role === roles.HEAD_HR) &&
        ([
          applicationStatus.OFFER_DISCUSSION,
          applicationStatus.JOINED,
          applicationStatus.CANDIDATE_DROP,
          applicationStatus.ABSCONDED,
          applicationStatus.OFFER_DECLINED,
          applicationStatus.SCREEN_HOLD,
          applicationStatus.YTS,
        ].includes(status) ||
          YTS_REGEX.test(status))
      ) {
        if ([applicationStatus?.OFFER_DISCUSSION].includes(status)) {
          const { error, value } = applicationOfferDiscussionSchema.validate(
            req?.body,
          );
          if (error) {
            const errorData = error.details.map((detail) => detail.message);
            return res.error(
              'Invalid Input or missing required fields',
              errorData,
              'AP-PATCH-14',
              400,
            );
          }
          let offerDetails: offerDetailsAttributes = value;
          if (
            [
              applicationStatus?.SCREENING,
              applicationStatus?.SCREEN_REJECT,
              applicationStatus?.ABSCONDED,
              applicationStatus?.CANDIDATE_DROP,
              applicationStatus?.JOINED,
              applicationStatus?.OFFER_DECLINED,
              applicationStatus?.OFFER_DISCUSSION,
            ].includes(application?.applicationStatus) ||
            ROUND_REJECT_REGEX.test(application.applicationStatus)
          ) {
            return res.error(
              'Application cannot be updated at this state',
              null,
              'AP-PATCH-15',
              500,
            );
          }

          const currentApplicationID =
            candidateDetails?.currentApplicationID ?? null;
          if (applicationID !== currentApplicationID) {
            return res.error(
              'Candidate is currently assigned in another requisition',
              null,
              'AP-PATCH-36',
              500,
            );
          } else {
            await candidateService.updateRequisitionStatusOfCandidateAsActive(
              application.candidateID,
              email,
            );
          }
          const feedbacks =
            await interviewService.getAllFeedbacksForApplication(applicationID);
          if (feedbacks.length === 0) {
            return res.error(
              'Unable to update application status.',
              null,
              'AP-PATCH-16',
              500,
            );
          }

          feedbacks.forEach((feedback: FeedbackAttributes) => {
            if (feedback?.feedbackStatus !== feedbackStatus?.APPROVED)
              return res.error(
                'All feedbacks are not yet approved',
                null,
                'AP-PATCH-17',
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

          if (
            [applicationStatus.OFFERED].includes(
              application?.applicationStatus ?? '',
            )
          ) {
            await applicationService.updateOfferStatusToNull(
              applicationID,
              email,
            );
            await candidateService.updateOfferStatusToNull(
              application.candidateID,
              email,
            );
            // TODO:remove bu and ta reject reasons here
            const { offerDetails: currentOfferDetails } =
              await applicationService.getOfferForApplication(applicationID);
            if (currentOfferDetails.buRemarks) {
              offerDetails = {
                ...offerDetails,
                buRemarks: currentOfferDetails.buRemarks,
              };
            }
          }
          const updatedOfferDetails =
            await applicationService.updateOfferDetails(
              applicationID,
              offerDetails,
              email,
            );
          if (!updatedOfferDetails) {
            throw Error('Unable to update offer details of candidate');
          }
          const updateDateOfJoining =
            await applicationService.updateDateOfJoiningInApplicationAndCandidate(
              application.applicationID,
              application.candidateID,
              offerDetails?.dateOfJoining,
              email,
            );
          if (!updateDateOfJoining) {
            throw Error('Unable to update date of joining of candidate');
          }
          const updateJoiningLocation =
            await applicationService.updateJoiningLocationInCandidateAndApplication(
              application.applicationID,
              application.candidateID,
              offerDetails?.joiningLocation,
              email,
            );
          if (!updateJoiningLocation) {
            throw Error('Unable to update joining location of candidate');
          }
          const returnedResponse =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              applicationStatus.OFFER_DISCUSSION,
              email,
            );
          if (!returnedResponse) {
            return res.error(
              'Unable to update current application status of candidate',
              null,
              'AP-PATCH-17',
              500,
            );
          }

          //send email to head Hr for offer approval
          if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
            const { offerDetails } =
              await applicationService.getOfferForApplication(applicationID);
            const dateOfJoining =
              await applicationService.getDateOfJoining(applicationID);
            const applicantData = {
              ...offerDetails,
              applicationID,
              dateOfJoining: dateOfJoining,
            };
            const createdBy = email;
            const getHeadHrEmail = await userService.getUsersByRoles(
              [roles.HEAD_HR],
              ['email'],
            );
            const parsedEmail = getHeadHrEmail.map(
              (userObject: any) => JSON.parse(JSON.stringify(userObject)).email,
            );
            const allStakeHolderEmail = [...parsedEmail];
            allStakeHolderEmail.forEach((email: string) => {
              const generateTaApprovalEmailTemplate =
                getTemplateForTaHeadOfferApproval({
                  applicantData,
                  createdBy,
                  requisitionID,
                });
              sendEmail(
                email,
                BU_OFFER_VERIFICATION_SUBJECT,
                generateTaApprovalEmailTemplate,
              );
            });
          }

          // const applicantData = { ...offerDetails, applicationID };
          // const createdBy = email;
          // if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
          //   ////send the email to the head HR/ta heads for approval rather than sending it to bu owners
          //   buOwnerDetails.email.forEach((email: string) => {
          //     const generateBuApprovalEmailTemplate =
          //       getTemplateForBUOfferApproval({
          //         applicantData,
          //         createdBy,
          //         requisitionID,
          //       });
          //     sendEmail(
          //       email,
          //       BU_OFFER_VERIFICATION_SUBJECT,
          //       generateBuApprovalEmailTemplate,
          //     );
          //   });
          // }
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            status,
          );
          return res.success('updated successfully', null);
        } else if (
          ([
            applicationStatus?.CANDIDATE_DROP,
            applicationStatus?.JOINED,
          ].includes(status) &&
            application?.applicationStatus === applicationStatus?.OFFERED) ||
          (status === applicationStatus.OFFER_DECLINED &&
            application?.applicationStatus === applicationStatus.OFFERED)
        ) {
          if (
            status === applicationStatus.JOINED &&
            application.offerStatus !== OFFER_STATUS.GREEN
          ) {
            return res.error('Offer status is not green', null);
          }
          const updatedApplication = await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
          if (
            updatedApplication &&
            [
              applicationStatus?.CANDIDATE_DROP,
              applicationStatus?.OFFER_DECLINED,
            ].includes(status)
          ) {
            await candidateService.updateRequisitionStatusOfCandidateAsPending(
              application.candidateID,
              email,
            );
          }

          if (!updatedApplication)
            return res.error(
              'Error in updating Application',
              null,
              'AP-PATCH-18',
              500,
            );

          if (status === applicationStatus.JOINED) {
            const requisitionId = application?.requisitionID ?? '';
            if (!requisitionId) {
              return res.error(
                'Requisition is id is not provided',
                null,
                'AP-PATCH-19',
                500,
              );
            }
            //add the applicant ID to the requisition table
            const addApplicantAsJoinedToRequisition = JSON.parse(
              JSON.stringify(
                await requisitionService.addApplicantAsJoinedToRequisition(
                  requisitionId,
                  applicationID,
                  email,
                ),
              ),
            );
            if (!addApplicantAsJoinedToRequisition) {
              return res.error(
                'Unable to add applicant as joined in requisition',
                null,
                'AP-PATCH-20',
                500,
              );
            }

            const { joinedApplications, totalToJoin } =
              addApplicantAsJoinedToRequisition;

            // the below code is used to close the requisition if all the applicants are joined
            // remove the commented code if you want to close the requisition if all the applicants are joined

            // if ((joinedApplications as number[]).length === totalToJoin) {
            //   const updateRequisition = await requisitionService.closedStatus(
            //     requisitionId as any,
            //     requisitionStatus?.CLOSED ?? '',
            //     email,
            //   );
            //   if (!updateRequisition) {
            //     return res.error(
            //       'Error in updating Requisition',
            //       null,
            //       'AP-PATCH-21',
            //       500,
            //     );
            //   }
            //   const updateOtherApplicantStatus =
            //     await applicationService.updateStatusToCloseForRemainingApplicant(
            //       //change it
            //       requisitionId.toString(),
            //       joinedApplications as number[],
            //       email,
            //     );

            //   if (!updateOtherApplicantStatus)
            //     return res.error(
            //       'Unable to cancel the remaining applicant',
            //       null,
            //       'AP-PATCH-22',
            //       500,
            //     );
            //   const cancelOtherRemainingInterview =
            //     await interviewService.cancelInterviewWithoutTransaction(
            //       requisitionId,
            //       email,
            //     );
            //   if (!cancelOtherRemainingInterview) {
            //     return res.error(
            //       'Unable to cancel the remaining interview',
            //       null,
            //       'AP-PATCH-23',
            //       500,
            //     );
            //   }
            // }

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
            await applicationService.updateJoiningLocationInCandidateAndApplication(
              application.applicationID,
              application.candidateID,
              joiningLocation,
              email,
            );
          } else {
            const updateDateOfJoiningToNull =
              await applicationService.updateDateOfJoiningInCandidate(
                application.candidateID,
                null,
                email,
              );
            if (!updateDateOfJoiningToNull) {
              throw Error('Unable to update date of joining of candidate');
            }

            await applicationService.updateJoiningLocationInCandidate(
              application.candidateID,
              null,
              email,
            );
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
              'AP-PATCH-24',
              500,
            );
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            status,
          );
          res.success('Updated successfully', null, 200);
        }
        //for technical hold
        // else if (
        //   [applicationStatus.TECHNICAL_HOLD].includes(status) &&
        //   ROUND_SCHEDULED_REGEX.test(application.applicationStatus)
        // ) {
        //   const updatedApplication = await applicationService.updateApplication(
        //     applicationID,
        //     applicationStatus.TECHNICAL_HOLD,
        //     email,
        //   );
        //   if (!updatedApplication)
        //     return res.error(
        //       'Error in updating Application',
        //       null,
        //       'AP-PATCH-32',
        //       500,
        //     );
        //   const updateCurrentApplicationStatusOfCandidate =
        //     await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
        //       application.candidateID,
        //       applicationStatus.TECHNICAL_HOLD,
        //       email,
        //     );
        //   if (!updateCurrentApplicationStatusOfCandidate)
        //     return res.error(
        //       'Unable to update the current application status of candidate',
        //       null,
        //       'AP-PATCH-33',
        //       500,
        //     );
        // await interviewService.cancelPendingInterviewOfApplication(
        //   applicationID,
        //   email,
        // );

        //   applicationService.sendEmailOnStatusChange(
        //     applicationOwner,
        //     candidateID,
        //     applicationID,
        //     name,
        //     requisitionID,
        //     previousState,
        //     status,
        //   );
        //   res.success('Updated successfully', null, 200);
        // }
        //checking if it is YTS and previous status is SCREEN_SELECT or any round selected
        else if (
          status === applicationStatus.YTS &&
          ([applicationStatus.SCREEN_SELECT].includes(
            application.applicationStatus,
          ) ||
            ROUND_SELECTED_REGEX.test(application.applicationStatus))
        ) {
          let statusToUpdate = '';
          //check if yts number is less than interview select number in case when previous status is not  screen_select
          if (
            application.applicationStatus === applicationStatus.SCREEN_SELECT
          ) {
            //case for applicant selected in screening
            statusToUpdate = `B${getStatusNumberFromRoundNumber(1, 'YTS')}.L1-YTS`;
          } else {
            //case for applicant if selected in interview
            const currentRoundNumber = parseInt(
              (application.applicationStatus.match(/(?<=L)\d+/) as any)[0],
            );
            const totalNumberOfInterviewRounds = (
              application?.interviewRounds ?? []
            ).length;
            if (currentRoundNumber === totalNumberOfInterviewRounds) {
              return res.error(
                'Already in the last round of interview',
                null,
                'AP-PATCH-34',
                500,
              );
            }
            statusToUpdate = `B${getStatusNumberFromRoundNumber(currentRoundNumber + 1, 'YTS')}.L${currentRoundNumber + 1}-YTS`;
          }
          //update the candidate and application
          const updatedApplication = await applicationService.updateApplication(
            applicationID,
            statusToUpdate,
            email,
          );
          if (!updatedApplication)
            return res.error(
              'Error in updating Application',
              null,
              'AP-PATCH-30',
              500,
            );
          const updateCurrentApplicationStatusOfCandidate =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              statusToUpdate,
              email,
            );
          if (!updateCurrentApplicationStatusOfCandidate)
            return res.error(
              'Unable to update the current application status of candidate',
              null,
              'AP-PATCH-31',
              500,
            );
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            statusToUpdate,
          );
          res.success('Updated successfully', null, 200);
        } else if (status === applicationStatus.ABSCONDED) {
          if (
            [
              applicationStatus.ABSCONDED,
              applicationStatus.JOINED,
              applicationStatus.OFFER_DECLINED,
              applicationStatus.CANDIDATE_DROP,
              applicationStatus.MOVED,
            ].includes(application?.applicationStatus) ||
            application.isTechnicalHold
          ) {
            return res.error(
              'Application status is already in end state',
              null,
            );
          }
          if (status === applicationStatus.ABSCONDED) {
            const errorValidation =
              applicationUpdateSchemaForAbscondState.validate(req?.body);
            if (errorValidation?.error) {
              const errorData = errorValidation?.error.details.map(
                (detail) => detail.message,
              );
              return res.error(
                'Invalid Input or missing required fields',
                errorData,
                'AP-PATCH-37',
                400,
              );
            }
            await applicationService.updateApplicationForAbscondState(
              applicationID,
              abscondReason,
              status,
              email,
            );
          } else {
            await applicationService.updateApplication(
              applicationID,
              status,
              email,
            );
          }
          await candidateService.updateRequisitionStatusOfCandidateAsPending(
            application.candidateID,
            email,
          );
          const allFeedbacksOfApplication =
            await interviewService.getAllFeedbacksForApplication(applicationID);
          if (allFeedbacksOfApplication.length > 0) {
            for (const feedback of allFeedbacksOfApplication) {
              if (feedback?.feedbackStatus === feedbackStatus.PENDING) {
                await applicationService.updateFeedbackWhenApplicantAbsconds(
                  feedback.feedbackID,
                  APPLICANT_ABSCONDED,
                );
              }
            }
          }

          let updateCurrentApplicationStatusOfCandidate = false;
          if (status === applicationStatus.ABSCONDED) {
            updateCurrentApplicationStatusOfCandidate =
              await candidateService.updateCurrentApplicationStatusOfCandidateOnAbscondWithoutTransaction(
                {
                  candidateID: application.candidateID,
                  status,
                  email,
                  abscondReason,
                },
              );
          } else {
            updateCurrentApplicationStatusOfCandidate =
              await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
                application.candidateID,
                status,
                email,
              );
          }
          if (!updateCurrentApplicationStatusOfCandidate)
            return res.error(
              'Unable to update the current application status of candidate',
              null,
              'AP-PATCH-25',
              500,
            );
          const updatePreviousStatusOfApplication =
            await applicationService.updatePreviousStatusOfApplication(
              application.applicationID,
              previousState,
              email,
            );

          const updateDateOfJoiningToNull =
            await applicationService.updateDateOfJoiningInCandidate(
              application.candidateID,
              null,
              email,
            );
          if (!updateDateOfJoiningToNull) {
            throw Error('Unable to update date of joining of candidate');
          }
          const updateJoiningLocation =
            await applicationService.updateJoiningLocationInCandidate(
              application.candidateID,
              null,
              email,
            );
          if (!updateJoiningLocation) {
            throw Error('Unable to update joining location of candidate');
          }
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            status,
          );
          return res.success('Updated successfully', null, 200);
        } else if (
          status === applicationStatus.SCREEN_HOLD &&
          application?.applicationStatus === applicationStatus.SCREENING
        ) {
          await applicationService.updateApplication(
            applicationID,
            status,
            email,
          );
          const updateCurrentApplicationStatusOfCandidate =
            await candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
              application.candidateID,
              applicationStatus.SCREEN_HOLD,
              email,
            );
          if (!updateCurrentApplicationStatusOfCandidate)
            return res.error(
              'Unable to update the current application status of candidate',
              null,
              'AP-PATCH-26',
              500,
            );
          applicationService.sendEmailOnStatusChange(
            applicationOwner,
            candidateID,
            applicationID,
            name,
            requisitionID,
            previousState,
            status,
          );
          return res.success('Updated successfully', null, 200);
        } else {
          return res.error('Invalid Status', null, 'AP-PATCH-27', 400);
        }
      } else {
        return res.error(
          'Unauthorized to this route',
          null,
          'AP-PATCH-28',
          401,
        );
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
        const application = await applicationService.readOneApplication(
          applicationId,
          role,
          email,
        );
        if (!application) {
          return res.error('Unable to read application', null, 'AP-PA-22', 500);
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
        const screeningQuestionnaire =
          await applicationService.getScreeningQuestionnaireWithoutTransaction(
            Number(applicationId),
          );
        const applicationData = {
          ...JSON.parse(JSON.stringify(application)),
          designation: requisition?.designation ?? '',
          grade: requisition?.grade ?? '',
          businessUnit: requisition?.businessUnit ?? '',
          requisitionStatus: requisition?.requisitionStatus ?? '',
          screeningQuestionnaire,
        };
        let allowedRecruiters: string[] = [];
        if (role === roles?.HR_RECRUITER) {
          const reportees = await userService.getAllReportees(email);
          allowedRecruiters = [...reportees, email];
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
              'AP-BU-21',
              500,
            );
          }
          if (businessUnitEmail.includes(email)) {
            return res.success(
              'Application fetched Successfully',
              applicationData,
              200,
            );
          } else if (requisition?.hiringManager ?? '' === email) {
            return res.success(
              'Application fetched Successfully',
              applicationData,
              200,
            );
          } else {
            return res.error('No applications found', {});
          }
        } else if ([roles.HEAD_HR, roles.ADMIN, roles.FINANCE].includes(role)) {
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
              applicationData,
              200,
            );
          }
        } else if (
          (role === roles?.HR_RECRUITER && allowedRecruiters.includes(email)) ||
          role === roles.BU_TA_HEAD
        ) {
          if (role === roles.BU_TA_HEAD) {
            const businessUnitDataArray: IBusinessUnit[] =
              await requisitionRepository.getBusinessUnitsForTaHead(email);
            const assingedBusinessUnitsForTaHead = businessUnitDataArray.map(
              (item) => item.businessUnit,
            );
            if (
              !assingedBusinessUnitsForTaHead.includes(
                applicationData?.businessUnit ?? '',
              )
            ) {
              return res.error('Unauthorized', null, 'AP-RO-50', 500);
            }
          }

          return res.success(
            'Application fetched successfully',
            applicationData,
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
              applicationID: application?.applicationID ?? '',
              requisitionID: application?.requisitionID ?? '',
              interviewRounds: application?.interviewRounds ?? '',
              candidateID: application?.candidateID ?? '',
              name: application?.name ?? '',
              email: application?.email ?? '',
              phone: application?.phone ?? '',
              currentLocation: application?.currentLocation ?? '',
              preferredLocation: application?.preferredLocation ?? '',
              skills: application?.skills ?? [],
              noticePeriod: application?.noticePeriod ?? null,
              experience: application?.experience ?? null,
              resumeFileKey: application?.resumeFileKey ?? '',
              applicationStatus: application?.applicationStatus ?? '',
              source: application?.source ?? '',
              isInternalSourcing: application?.isInternalSourcing ?? true,
              recruiterRemark: application?.recruiterRemark ?? null,
              dateOfJoining: application?.dateOfJoining ?? null,
              joiningLocation: application?.joiningLocation ?? null,
              screenRejectReason: application?.screenRejectReason ?? null,
              buRejectReason: application?.buRejectReason ?? null,
              screenedBy: application?.screenedBy ?? null,
              designation: requisition?.designation ?? '',
              grade: requisition?.grade ?? '',
              businessUnit: requisition?.businessUnit ?? '',
              createdBy: application?.createdBy ?? '',
              updatedBy: application?.updatedBy ?? '',
              createdAt: application?.createdAt ?? '',
              updatedAt: application?.updatedAt ?? '',
              countryCode: application?.countryCode ?? '',
              relevantExperience: application?.relevantExperience ?? null,
              referredBy: application?.referredBy ?? null,
              movedTo: application?.movedTo ?? null,
              movedFrom: application?.movedFrom ?? null,
              currentCompany: application?.currentCompany ?? null,
              screeningQuestionnaire,
              taRejectReason: application?.taRejectReason ?? null,
              currentCTC: application?.currentCTC ?? null,
              expectedCTC: application?.expectedCTC ?? null,
              degree: application?.degree ?? null,
              specialization: application?.specialization ?? null,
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
            'You are an unauthorized Person to access this route',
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
  router.get(
    '/:applicationID/offerDetails',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        let data = null;
        const { email = '', role = '' } = (req as any)?.user;
        const applicationID = req?.params?.applicationID ?? '';
        const applicationDetails =
          await applicationService.readApplication(applicationID);
        if (!applicationDetails) {
          return res.error(
            'Unable to fetch the application details',
            null,
            'AP-OS-1',
            500,
          );
        }
        if ([roles?.PANELIST, roles?.HIRING_MANAGER].includes(role)) {
          return res.error(
            'Forbidden to access this route',
            undefined,
            'AP-OS-2',
            403,
          );
        }
        const requisitionDetails = await requisitionService.getRequisitionById(
          applicationDetails?.requisitionID as unknown as string,
        );
        if (!requisitionDetails) {
          return res.error(
            'Unable to get requisition details',
            undefined,
            'AP-OS-3',
            500,
          );
        }
        let allowedRecruiters: string[] = [];
        if (role === roles?.HR_RECRUITER) {
          const reportees = await userService.getAllReportees(email);
          allowedRecruiters = [...reportees, email];
        }
        if (role === roles?.BU_OWNER) {
          const businessUnitEmail =
            await requisitionService.getBusinessUnitEmail(
              (requisitionDetails as any)?.businessUnit ?? '',
            );
          if (!businessUnitEmail) {
            return res.error(
              'Unable to find the business Unit Email',
              null,
              'AP-OS-4',
              500,
            );
          }
          if (businessUnitEmail.includes(email)) {
            data = await applicationService.getOfferDetails(
              applicationID as unknown as number,
            );
          } else {
            return res.error('Unauthorized', null, 'AP-OS-7', 401);
          }
        } else if (
          role === roles?.FINANCE ||
          role === roles?.HEAD_HR ||
          role === roles?.ADMIN ||
          role === roles.HR_OPS ||
          role === roles.BU_TA_HEAD
        ) {
          const userDetails = await userService.readUser(email);
          if (!userDetails) {
            return res.error(
              'Unable to fetch the User Details',
              null,
              'AP-OS-5',
              500,
            );
          }
          if (userDetails?.email === email) {
            data = await applicationService.getOfferDetails(
              applicationID as unknown as number,
            );
          }
        } else if (
          role === roles?.HR_RECRUITER &&
          allowedRecruiters.includes(email)
        ) {
          data = await applicationService.getOfferDetails(
            applicationID as unknown as number,
          );
        } else {
          return res.error('Unauthorized', null, 'AP-OS-6', 401);
        }

        return res.success('Offer details fetched successfully', data);
      } catch (error) {
        next(error);
      }
    },
  );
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
        const businessUnitOfRequisition =
          requisitionDetails?.businessUnit ?? '';
        const businessUnitsOfRequestedUser =
          await requisitionService.getBuNamesByEmail(email);
        const businessUnitsOfUser = businessUnitsOfRequestedUser.map(
          (buObject) => {
            return buObject?.businessUnit ?? '';
          },
        );
        const businessUnitsOfRequestedUserAsTaHead =
          await requisitionService.getOnlyBuNamesByEmailForTAHead(email);

        if (
          role === roles?.ADMIN ||
          role === roles?.HR_OPS ||
          role === roles?.HIRING_MANAGER ||
          role === roles?.HR_RECRUITER ||
          role === roles.HEAD_HR ||
          role === roles.FINANCE ||
          (role === roles?.BU_OWNER &&
            businessUnitsOfUser.includes(businessUnitOfRequisition)) ||
          (role === roles?.BU_TA_HEAD &&
            businessUnitsOfRequestedUserAsTaHead.includes(
              businessUnitOfRequisition,
            ))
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
              feedbackSubmittedBy: feedbackDetails?.submittedBy ?? '',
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
    '/newInterviewRound',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };
        if (
          ![
            roles.HR_RECRUITER,
            roles.ADMIN,
            roles.BU_TA_HEAD,
            roles.HEAD_HR,
          ].includes(role)
        ) {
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
            applicationStatus.CANDIDATE_DROP,
            applicationStatus.JOINED,
            applicationStatus.OFFERED,
            applicationStatus.OFFER_DECLINED,
            applicationStatus.SCREENING,
            applicationStatus.SCREEN_REJECT,
            applicationStatus.BU_REJECT,
            applicationStatus.TA_OFFER_APPROVED,
            applicationStatus.TA_OFFER_REJECTED,
          ].includes(application?.applicationStatus) ||
          ROUND_REJECT_REGEX.test(application.applicationStatus) ||
          application.isTechnicalHold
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
  //to revert the screening process of application
  router.patch(
    '/:applicationID/revertScreening',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };

        const applicationID: number | null = req.params.applicationID
          ? Number(req.params.applicationID)
          : null;
        if (!applicationID) {
          return res.error('applicationID is required', undefined, 'AP-RV-1');
        }
        const applicationUpdateResponse =
          await applicationService.revertApplicationToScreening(
            applicationID,
            email,
            role,
            transaction,
          );

        await transaction.commit();
        return res.success(
          'Application status reverted successfully',
          applicationUpdateResponse,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  //to revert the technical hold state of application
  router.patch(
    '/:applicationID/revertTechnicalHold',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };

        const applicationID: number | null = req.params.applicationID
          ? Number(req.params.applicationID)
          : null;
        if (!applicationID) {
          await transaction.rollback();
          return res.error('applicationID is required', undefined, 'AP-RVTH-1');
        }
        const applicationUpdateResponse =
          await applicationService.revertApplicationFromTechnicalHold(
            applicationID,
            email,
            role,
            transaction,
          );

        await transaction.commit();
        return res.success(
          'Application status changed successfully',
          applicationUpdateResponse,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.patch(
    '/:applicationID/technicalHold',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };

        const applicationID: number | null = req.params.applicationID
          ? Number(req.params.applicationID)
          : null;
        if (!applicationID) {
          await transaction.rollback();
          return res.error('applicationID is required', undefined, 'AP-TH-1');
        }
        const applicationUpdateResponse =
          await applicationService.technicalHold(
            applicationID,
            email,
            role,
            transaction,
          );

        await transaction.commit();
        return res.success(
          'Application status changed successfully',
          applicationUpdateResponse,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.patch(
    '/:applicationID/revertAbscond',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };

        const applicationID: number | null = req.params.applicationID
          ? Number(req.params.applicationID)
          : null;
        if (!applicationID) {
          await transaction.rollback();
          return res.error('applicationID is required', undefined, 'AP-RVAB-1');
        }

        if (![roles.ADMIN].includes(role)) {
          await transaction.rollback();
          return res.error('Unauthorized', undefined, 'AP-RVAB-2');
        }
        const applicationUpdateResponse =
          await applicationService.revertApplicationFromAbsconded(
            applicationID,
            email,
            role,
            transaction,
          );

        await applicationService.updateFeedbacksInAbscondRevert(
          applicationID,
          email,
          role,
          transaction,
        );
        const response =
          await applicationService.updatePreviousStatusOfApplicationWithTransaction(
            applicationID,
            email,
            transaction,
          );

        await transaction.commit();
        return res.success(
          'Application status reverted successfully',
          response,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.post(
    '/move',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { email, role } = (req as any)?.user ?? {
          email: '',
          role: '',
        };
        if (
          ![roles.HR_RECRUITER, roles.ADMIN, roles.BU_TA_HEAD].includes(role)
        ) {
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'Forbidden to access this route',
            undefined,
            'AP-MV-1',
            400,
          );
        }
        const { error, value } = applicationMoveSchema.validate(
          req?.body ?? {},
        );
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-MV-2',
            400,
          );
        }
        const { applicationID, requisitionID }: Record<string, number> = value;

        const response =
          await applicationService.moveApplicationToDifferentRequisition(
            applicationID,
            requisitionID,
            transaction,
            role,
            email,
          );

        //update interviews and feedback whose feedback is pending to invalid
        const cancelResponse =
          await interviewService.cancelPendingInterviewOfApplicationWithTransaction(
            applicationID,
            email,
            transaction,
          );

        if (!cancelResponse) {
          throw {
            statusCode: 500,
            message: 'Unable to cancel pending interviews of applicant',
          };
        }
        await transaction.commit();
        return res.success('Successfully moved application', response);
      } catch (error) {
        await transaction.rollback(); // Rollback the transaction if there is an error
        next(error);
      }
    },
  );
  router.patch(
    '/dateOfJoining',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };

        const { error, value } = updateDateOfJoiningSchema.validate(
          req?.body ?? {},
        );
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-DJ-1',
            400,
          );
        }
        const {
          applicationID,
          dateOfJoining,
        }: { applicationID: number; dateOfJoining: DateOnlyDataType } = value;

        const updatedDateOfJoining =
          await applicationService.updateDateOfJoiningForApplicant(
            applicationID,
            dateOfJoining,
            email,
            role,
            transaction,
          );

        await transaction.commit();
        return res.success(
          'Date of Joining updated successfully',
          {
            applicationID: updatedDateOfJoining.applicationID,
            dateOfJoining: updatedDateOfJoining.dateOfJoining,
          },
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );

  router.put(
    '/offerDetails',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };

        const { error, value } = applicationOfferUpdateSchema.validate(
          req?.body ?? {},
        );
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-OD-1',
            400,
          );
        }
        const offerDetails: offerDetailsAttributes = {
          name: value.name,
          designation: value.designation,
          grade: value.grade,
          ctc: value.ctc,
          fixedCTC: value.fixedCTC,
          variableCTC: value.variableCTC,
          joiningBonus: value.joiningBonus,
          joiningBonusClauses: value.joiningBonusClauses,
          stocks: value.stocks,
          manager: value.manager,
          remarks: value.remarks,
          dateOfJoining: value.dateOfJoining,
          buRemarks: null,
          taRemarks: null,
          joiningLocation: value.joiningLocation,
        };
        const applicationID: number = value.applicationID;
        const updateOfferDetails =
          await applicationService.updateOfferDetailsOfApplication(
            applicationID,
            offerDetails,
            email,
            role,
            transaction,
          );

        await transaction.commit();
        return res.success(
          'Offer details updated successfully',
          {
            ...updateOfferDetails.offerDetails,
            dateOfJoining: updateOfferDetails.dateOfJoining,
            joiningLocation: updateOfferDetails.joiningLocation,
          },
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.patch(
    '/offerStatus',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };

        const { error, value } = offerStatusUpdateSchema.validate(
          req?.body ?? {},
        );
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AP-POS-1',
            400,
          );
        }
        const {
          applicationID,
          offerStatus,
          message,
        }: { applicationID: number; offerStatus: number; message: string } =
          value;
        let offerStatusMessage: IOfferStatusMessage = {
          message,
          createdBy: email,
          currentOfferStatus: offerStatus,
          timeStamp: new Date().toISOString(),
        };

        const updateOfferStatus = await applicationService.updateOfferStatus(
          applicationID,
          offerStatus,
          offerStatusMessage,
          email,
          role,
          transaction,
        );

        await transaction.commit();
        return res.success(
          'Offer status updated successfully',
          updateOfferStatus,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.get(
    '/feedbackReport/:applicationID',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };
        if (!role || !email) {
          return res.error('Invalid role and email', null, 'AP-FR-1', 500);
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
        const application = await applicationService.readOneApplication(
          applicationId,
          role,
          email,
        );
        if (!application) {
          return res.error('Unable to read application', null, 'AP-FR-2', 500);
        }
        const findAllFeedbacksofApplication =
          await applicationService.getAllFeedbacksForApplication(
            Number(applicationId),
          );
        if (findAllFeedbacksofApplication.length === 0) {
          return res.error(
            'Not enough data to download feedback',
            null,
            'AP-FR-3',
            500,
          );
        }
        const feedbackResponse = findAllFeedbacksofApplication
          ?.map((feedback: any) => generateTextForFeedbackReport(feedback))
          .join('\n');
        const uploadFileResponse = await uploadFileToCloud({
          body: feedbackResponse,
          contentType: 'text/plain',
        });
        const getDocumentLink = await getS3DocumentURL({
          Key: uploadFileResponse.data.Key,
        });
        return res.success(
          'Application fetched successfully',
          getDocumentLink,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default application;
