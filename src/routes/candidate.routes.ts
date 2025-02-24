import { NextFunction, Request, Response, Router } from 'express';
import { envConfiguration } from '../configs/env.config';
import { ICandidates } from '../database/models/Candidates.models';
import ApplicationService from '../services/Application.service';
import CandidateService from '../services/Candidate.service';
import RequisitionService from '../services/Requisition.service';
import UserService from '../services/User.service';
import { createPresignedURL, getS3DocumentURL } from '../utils/aws.utils';
import {
  applicationStatus,
  candidateStatus,
  requisitionStatus,
  roles,
  SCREENING_QUESTION_EMAIL_SUBJECT,
  VLSI_VERTICALS,
} from '../utils/constants.utils';
import {
  generateCandidateScreeningEmailTemplate,
  getHiringMangerMailTemplateOnApplicationAddition,
} from '../utils/mailTemplates';
import { sendEmail, sendEmailWithCc } from '../utils/sendMail.utils';
import {
  candidateSchema,
  orchestrateUpdateSchema,
} from '../validations/candidate.validations';
import auth from './middleware/auth.middleware';
import { IUser } from 'utils/interfaces';
import { conversationalRecruiterRemarkAttributes } from 'database/models/Application.models';
import { generateOtp } from '../utils/functions.utils';
const { sequelize } = require('../../models/index');

function candidate() {
  const router = Router();
  const candidateService = new CandidateService();
  const applicationService = new ApplicationService();
  const requisitionService = new RequisitionService();
  const userService = new UserService();

  // router.post(
  //   '/',
  //   auth,
  //   async (req: Request, res: Response, next: NextFunction) => {
  //     try {
  //       const createdBy = (req as any)?.user?.email ?? '';
  //       const updatedBy = createdBy;
  //       const {
  //         name,
  //         email,
  //         phone,
  //         skills,
  //         currentCTC,
  //         expectedCTC,
  //         noticePeriod,
  //         currentLocation,
  //         preferredLocation,
  //         experience,
  //         resumeFileKey,
  //         source,
  //         recruiterRemark = null,
  //         countryCode = null,
  //         relevantExperience,
  //         referredBy,
  //         currentCompany = null,
  //       } = req.body;
  //       const errorValidation = candidateSchema?.validate(req.body);
  //       if (errorValidation?.error) {
  //         const errorData = errorValidation?.error.details.map(
  //           (detail) => detail.message,
  //         );
  //         return res.error(
  //           'Invalid Input or missing required fields',
  //           errorData,
  //           'CR-POST-1-1',
  //           400,
  //         );
  //       }
  //       const parsedRecruiterRemark: conversationalRecruiterRemarkAttributes = {
  //         message: recruiterRemark,
  //         createdBy,
  //         timeStamp: new Date().toISOString(),
  //       };
  //       const data: ICandidates = {
  //         name: name,
  //         email: email,
  //         phone: phone,
  //         currentLocation: currentLocation,
  //         preferredLocation: preferredLocation,
  //         skills: skills,
  //         currentCTC: currentCTC ?? null,
  //         expectedCTC: expectedCTC ?? null,
  //         noticePeriod: noticePeriod,
  //         experience: experience,
  //         resumeFileKey: resumeFileKey ?? null,
  //         createdBy: createdBy,
  //         updatedBy: updatedBy,
  //         owner: createdBy,
  //         currentApplicationStatus: '',
  //         source,
  //         recruiterRemark: !recruiterRemark ? null : recruiterRemark,
  //         conversationalRecruiterRemark: !recruiterRemark
  //           ? []
  //           : [parsedRecruiterRemark],
  //         countryCode: countryCode || null,
  //         relevantExperience,
  //         referredBy: referredBy ?? null,
  //         currentCompany,
  //       };
  //       const response = await candidateService.createCandidate(data);
  //       if (!response) {
  //         return res.error(
  //           'Error while creating Candidate profile',
  //           null,
  //           'INTERNAL_SERVER_ERROR',
  //           500,
  //         );
  //       }
  //       return res.success('Candidate added successfully!', response, 201);
  //     } catch (error: any) {
  //       next(error);
  //     }
  //   },
  // );

  //creating an orchestration layer for candidate and application
  router.post(
    '/orchestrate',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        await sequelize.transaction(async (transaction: any) => {
          const createdBy = (req as any)?.user?.email ?? '';
          const updatedBy = createdBy;
          const userRole = (req as any)?.user?.role ?? '';
          const emailOfRequestedUser = createdBy;

          const { requisitionID } = req.body;

          const errorValidation = candidateSchema?.validate(req?.body ?? {});
          if (errorValidation?.error) {
            const errorData = errorValidation?.error.details.map(
              (detail) => detail.message,
            );
            return res.error(
              'Invalid Input or missing required fields',
              errorData,
              'CR-PUT-1',
              400,
            );
          }
          const {
            name,
            email,
            phone,
            preferredLocation,
            currentLocation,
            skills,
            currentCTC,
            expectedCTC,
            noticePeriod,
            experience,
            resumeFileKey,
            source,
            recruiterRemark = null,
            countryCode,
            relevantExperience,
            referredBy,
            currentCompany = null,
          } = errorValidation.value;

          const parsedRecruiterRemark: conversationalRecruiterRemarkAttributes =
            {
              message: recruiterRemark,
              createdBy,
              timeStamp: new Date().toISOString(),
            };
          const candidateData: ICandidates = {
            name,
            email,
            phone,
            preferredLocation: preferredLocation ?? null,
            currentLocation: currentLocation ?? null,
            skills,
            currentCTC: currentCTC ?? null,
            expectedCTC: expectedCTC ?? null,
            noticePeriod: noticePeriod ?? null,
            experience: experience ?? null,
            resumeFileKey: resumeFileKey ?? null,
            createdBy,
            updatedBy,
            owner: createdBy,
            candidateStatus: requisitionID
              ? candidateStatus.ACTIVE
              : candidateStatus.PENDING,
            requisitions: requisitionID ? [Number(requisitionID)] : undefined,
            currentApplicationStatus: '',
            source,
            recruiterRemark: !recruiterRemark ? null : recruiterRemark,
            conversationalRecruiterRemark: !recruiterRemark
              ? []
              : [parsedRecruiterRemark],
            countryCode: countryCode || '',
            relevantExperience: relevantExperience ?? null,
            referredBy: referredBy ?? null,
            currentCompany,
          };
          const candidateResponse =
            await candidateService.createCandidateWithTransaction(
              candidateData,
              transaction,
            );
          if (!candidateResponse) {
            throw Error('Error while creating Candidate profile');
          }
          if (!requisitionID) {
            // If requisitionID is not provided, create only candidate
            return res.success(
              'Candidate added successfully!',
              candidateResponse,
              201,
            );
          } else {
            // If requisitionID is provided, create both candidate and application

            const getInterviewRoundsDetails =
              await requisitionService.getRequisitionById(requisitionID);
            const hiringManagerEmail =
              getInterviewRoundsDetails?.hiringManager ?? '';
            const requisitionTitle = getInterviewRoundsDetails?.title ?? '';
            const businessUnit =
              getInterviewRoundsDetails?.businessUnit ?? null;
            const isScreeningRequired =
              getInterviewRoundsDetails?.isScreeningRequired ?? true;
            const interviewRounds =
              getInterviewRoundsDetails?.interviewRounds ?? [];
            const vertical = getInterviewRoundsDetails?.vertical ?? null;
            if (
              getInterviewRoundsDetails?.requisitionStatus !==
              requisitionStatus.ACTIVE
            ) {
              throw {
                statusCode: 500,
                message: 'Application cannot be created at this state',
              };
            }
            const candidateID = candidateResponse.candidateID;
            const updatedBusinessUnitAndVertical =
              await candidateService.updateBusinessUnitAndVerticalInCandidateWithTransaction(
                candidateID as number,
                businessUnit,
                vertical,
                emailOfRequestedUser,
                transaction,
              );
            if (!updatedBusinessUnitAndVertical) {
              throw {
                statusCode: 500,
                message:
                  'Unable to update businessUnit and vertical in candidate',
              };
            }
            let otp = null;
            if (
              ['VLSI'].includes(businessUnit as string) &&
              [VLSI_VERTICALS.DV].includes(vertical as string) &&
              isScreeningRequired === false
            ) {
              otp = generateOtp();
            }
            const applicationData = {
              requisitionID,
              interviewRounds: interviewRounds,
              candidateID,
              name,
              email,
              phone,
              currentCTC: currentCTC ?? null,
              expectedCTC: expectedCTC ?? null,
              noticePeriod: noticePeriod ?? null,
              resumeFileKey,
              preferredLocation: preferredLocation ?? null,
              currentLocation: currentLocation ?? null,
              skills,
              experience: experience ?? null,
              isInternalSourcing: false,
              applicationStatus: isScreeningRequired
                ? applicationStatus.SCREENING
                : applicationStatus.SCREEN_SELECT,
              createdBy,
              updatedBy: createdBy,
              owner: createdBy,
              source,
              recruiterRemark: !recruiterRemark ? null : recruiterRemark,
              conversationalRecruiterRemark: !recruiterRemark
                ? []
                : [parsedRecruiterRemark],
              countryCode: countryCode || '',
              relevantExperience: relevantExperience ?? null,
              referredBy: referredBy ?? null,
              currentCompany,
              businessUnit,
              vertical,
              otp: otp,
            };

            const applicationResponse =
              await applicationService.createApplicationWithTransaction(
                applicationData as any,
                transaction,
              );
            const applicationStatusOfApplication =
              applicationResponse?.applicationStatus ?? '';
            if (!applicationResponse) {
              throw Error('Error in creating the application');
            }
            const updatedCurrentApplicationStatus =
              await candidateService.updateCurrentApplicationStatusOfCandidate(
                candidateID as number,
                applicationStatusOfApplication,
                emailOfRequestedUser,
                transaction,
              );
            if (!updatedCurrentApplicationStatus) {
              throw Error(
                'Error in updating currentApplicationStatus of candidate',
              );
            }
            const updatedApplicationIdInCandidate =
              await candidateService.updateCurrentApplicationIdOfCandidateWithTransaction(
                candidateID as number,
                applicationResponse.applicationID,
                emailOfRequestedUser,
                transaction,
              );
            if (!updatedApplicationIdInCandidate) {
              throw Error(
                'Error in updating currentApplicationStatus of candidate',
              );
            }
            if (isScreeningRequired) {
              const getHiringMangerName =
                await requisitionService.getDetailsOfHiringManager(
                  hiringManagerEmail,
                );
              const getHiringManagerRole =
                await userService.readUser(hiringManagerEmail);
              const roleInDBOfHiringManager = getHiringManagerRole?.role ?? '';
              const emailBodyForManager =
                getHiringMangerMailTemplateOnApplicationAddition({
                  applicantData: applicationResponse,
                  requisitionTitle,
                  hiringMangerName: getHiringMangerName,
                  roleOfHiringManager: roleInDBOfHiringManager,
                  businessUnit,
                });
              const emailSubject = 'New application screening details';
              if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
                sendEmail(
                  hiringManagerEmail,
                  emailSubject,
                  emailBodyForManager,
                );
              }
            }

            if (
              envConfiguration.IS_ALLOWED_TO_SEND_EMAIL &&
              applicationResponse.email &&
              ['VLSI'].includes(businessUnit as string) &&
              [VLSI_VERTICALS.DV].includes(vertical as string) &&
              isScreeningRequired === false
            ) {
              const emailTemplateForCandidate =
                generateCandidateScreeningEmailTemplate(
                  applicationResponse?.name ?? 'Candidate',
                  applicationResponse?.applicationID ?? '',
                  otp as string,
                  envConfiguration?.DV_SCREENING_FORM_LINK ?? '--',
                );
              sendEmailWithCc(
                applicationResponse?.email ?? '',
                applicationResponse?.owner ?? '',
                SCREENING_QUESTION_EMAIL_SUBJECT,
                emailTemplateForCandidate,
              );
              const data =
                await applicationService.updateIsQuestionnaireEmailSentAsTrueWithTransaction(
                  applicationResponse?.applicationID,
                  transaction,
                );
            }
            return res.success(
              'Candidate and Application created successfully!',
              {
                candidateID: candidateID,
                applicationID: applicationResponse.applicationID,
              },
              201,
            );
          }
        });
      } catch (error) {
        // await t.rollback(); // Rollback the transaction if there is an error
        next(error);
      }
    },
  );

  //api to update both candidate and current application of the candidate

  //todo:update the role and permissions to access this
  router.put(
    '/orchestrate',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const t = await sequelize.transaction();
      try {
        // const candidateID:number|null = (req?.query?.candidateID as unknown as  number)?? null;
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const emailOfUser: string = user?.email ?? '';
        if ([roles.PANELIST].includes(role)) {
          return res.error('Forbidden', null, 'CO-PUT-3', 403);
        }
        const { error, value } = orchestrateUpdateSchema?.validate(
          req?.body ?? {},
        );
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await t.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'CO-PUT-1',
            400,
          );
        }
        const {
          candidateID,
          willUpdateCurrentApplication,
          name,
          email,
          phone,
          countryCode,
          currentLocation,
          preferredLocation,
          skills,
          currentCTC,
          expectedCTC,
          noticePeriod,
          experience,
          resumeFileKey,
          source,
          recruiterRemark,
          relevantExperience,
          referredBy,
          currentCompany,
        } = value ?? {};
        if (email) {
          const duplicateCandidateWithEmail =
            await candidateService.checkCandidateExistsByEmailWithTransaction(
              email,
              t,
            );
          if (
            duplicateCandidateWithEmail !== null &&
            duplicateCandidateWithEmail?.candidateID !== candidateID
          ) {
            throw {
              statusCode: 500,
              message: 'Another candidate with same email exists',
            };
          }
        }
        if (phone) {
          const duplicateCandidateWithPhone =
            await candidateService.checkCandidateExistsByPhoneWithTransaction(
              phone,
              t,
            );

          if (
            duplicateCandidateWithPhone !== null &&
            duplicateCandidateWithPhone?.candidateID !== candidateID
          ) {
            throw {
              statusCode: 500,
              message: 'Another candidate with same phone exists',
            };
          }
        }

        const dataToAdd = {
          name,
          email,
          phone,
          countryCode: countryCode ?? '',
          currentLocation,
          preferredLocation,
          skills,
          currentCTC,
          expectedCTC,
          noticePeriod,
          experience,
          resumeFileKey,
          source,
          recruiterRemark,
          relevantExperience,
          updatedBy: emailOfUser,
          referredBy: referredBy ?? null,
          currentCompany: currentCompany ?? null,
        };
        const recruiterRemarkToAdd: conversationalRecruiterRemarkAttributes | null =
          recruiterRemark
            ? {
                message: recruiterRemark,
                createdBy: emailOfUser,
                timeStamp: new Date().toISOString(),
              }
            : null;

        if (!candidateID) {
          await t.rollback(); // Rollback the transaction if there is an error
          return res.error('Unable to get candidateID', null, 'CO-PUT-2');
        }
        const response =
          await candidateService.updateCandidateAndCurrentApplication(
            candidateID,
            willUpdateCurrentApplication,
            dataToAdd,
            recruiterRemarkToAdd,
            t,
          );
        t.commit(); //commit the transaction on success
        return res.success('Updated successfully', response);
      } catch (error) {
        await t.rollback(); // Rollback the transaction if there is an error
        next(error);
      }
    },
  );

  //Creating presigned url
  router.get(
    '/createPresignedURL',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const getPresignedResponse = await createPresignedURL();
        res.success(
          'Successfully created presigned url',
          getPresignedResponse.data,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/:input/exists',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const { input } = req.params;
      const getDetails =
        await candidateService.getCandidateDetailsByEmailPhone(input);
      if (!getDetails) {
        return res.error(
          'Candidate Does not exist',
          {
            status: false,
          },
          'CA-RO-1',
          500,
        );
      }
      return res.success(
        'Candidate exists with this input!',
        {
          status: true,
        },
        200,
      );
    },
  );

  //get api for individual candidates
  router.get(
    '/:candidateID',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const candidateID: string = req?.params?.candidateID ?? '';
        const { email, role } = (req as any)?.user ?? {};
        if (role === roles.PANELIST) {
          return res.error('Unauthorized to this route', null, 'CA-GE-1');
        }

        const getCandidateDetails =
          await candidateService.getCandidateAndApplications(
            candidateID,
            role,
            email,
          );
        return res.success(
          'Candidate details fetched successfully',
          getCandidateDetails ?? {},
          200,
        );
      } catch (error: any) {
        next(error);
      }
    },
  );

  //put api for individual candidates
  router.put(
    '/:candidateID',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const updatedBy = (req as any)?.user?.email ?? '';
        const candidateID: string = req?.params?.candidateID ?? '';
        const {
          name,
          email,
          phone,
          preferredLocation,
          currentLocation,
          skills,
          currentCTC,
          expectedCTC,
          noticePeriod,
          experience,
          resumeFileKey,
          source,
          recruiterRemark = null,
          referredBy,
          currentCompany = null,
        } = req.body;
        const errorValidation = candidateSchema?.validate(req.body);
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'CR-PUT-1-2',
            400,
          );
        }
        const data = {
          name,
          email,
          phone,
          preferredLocation,
          currentLocation,
          skills,
          currentCTC,
          expectedCTC,
          noticePeriod,
          experience,
          resumeFileKey,
          updatedBy,
          source,
          recruiterRemark: !recruiterRemark ? null : recruiterRemark,
          referredBy: referredBy ?? null,
          currentCompany,
        };
        const recruiterRemarkToAdd: conversationalRecruiterRemarkAttributes | null =
          recruiterRemark
            ? {
                message: recruiterRemark,
                createdBy: updatedBy,
                timeStamp: new Date().toISOString(),
              }
            : null;
        const updatedCandidateDetails = await candidateService.updateCandidate(
          candidateID,
          data,
          recruiterRemarkToAdd,
        );
        return res.success(
          'Candidate details updated successfully',
          updatedCandidateDetails,
          200,
        );
      } catch (error: any) {
        next(error);
      }
    },
  );

  //This is for getting the downloadable link
  router.get(
    '/:candidateID/resume',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const candidateID: string = req?.params?.candidateID ?? '';
        const getCandidateDetails =
          await candidateService.getCandidateDetails(candidateID);
        let key = req.body.key;
        if (getCandidateDetails && 'resumeFileKey' in getCandidateDetails) {
          key = getCandidateDetails?.resumeFileKey?.key ?? '';
        }
        const getPresignedResponse = await getS3DocumentURL({
          Key: key,
        });
        if (!getPresignedResponse?.data) {
          throw Error('Cannot create download link');
        }
        res.success(
          'Successfully created presigned url',
          getPresignedResponse.data,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );

  //Delete api for candidate
  router.delete(
    '/:candidateID',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const candidateID: string = req?.params?.candidateID ?? '';
        const email = (req as any)?.user?.email ?? '';
        const result = await candidateService.deleteCandidate(
          candidateID,
          email,
        );

        return res.success(result as any, { candidateID: candidateID }, 200);
      } catch (error: any) {
        next(error);
      }
    },
  );
  router.patch(
    '/owner',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role } = req.user as IUser;
        if (![roles.ADMIN, roles.HEAD_HR].includes(role)) {
          await transaction.rollback();
          return res.error('Insufficient access', null, 'CA-PA-1', 400);
        }
        const { previousOwnerEmail = '', newOwnerEmail = '' } = req?.body;
        const updateResponse =
          await candidateService.updateAssigneeOfCandidatesAndApplications(
            previousOwnerEmail,
            newOwnerEmail,
            transaction,
          );
        if (!updateResponse) {
          await transaction.rollback();
          return res.error(
            updateResponse?.message ?? 'Something went wrong',
            null,
            updateResponse?.code ?? 'CA-PA-2',
            updateResponse?.status ?? 500,
          );
        }
        await transaction.commit();
        return res.success(
          'Success! Updated the candidates and application owner',
          updateResponse,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.patch(
    '/:candidateID/:newOwnerEmail',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const { role } = req.user as IUser;
        if (![roles.ADMIN, roles.HEAD_HR, roles.BU_TA_HEAD].includes(role)) {
          await transaction.rollback();
          return res.error('Insufficient access', null, 'CA-PACO-1', 400);
        }
        const { candidateID = '', newOwnerEmail = '' } = req?.params;
        const updateResponse =
          await candidateService.updateAssigneeOfCandidateAndApplications(
            candidateID,
            newOwnerEmail,
            transaction,
          );
        if (!updateResponse) {
          await transaction.rollback();
          return res.error('Something went wrong', null, 'CA-PACO-2', 500);
        }
        await transaction.commit();
        return res.success(
          'Success! Updated the candidates and application owner',
          updateResponse,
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

export default candidate;
