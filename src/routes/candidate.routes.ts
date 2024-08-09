import { Router, Request, Response, NextFunction } from 'express';
import CandidateService from '../services/Candidate.service';
import { ICandidates } from '../database/models/Candidates.models';
import { candidateSchema } from '../validations/candidate.validations';
import auth from './middleware/auth.middleware';
import { createPresignedURL, getS3DocumentURL } from '../utils/aws.utils';
import {
  applicationStatus,
  candidateStatus,
  requisitionStatus,
  roles,
} from '../utils/constants.utils';
import ApplicationService from '../services/Application.service';
import RequisitionService from '../services/Requisition.service';
import { getHiringMangerMailTemplateOnApplicationAddition } from '../utils/mailTemplates';
import { sendEmail } from '../utils/sendMail.utils';
import { envConfiguration } from '../configs/env.config';
import UserService from '../services/User.service';
const { sequelize } = require('../../models/index');

function candidate() {
  const router = Router();
  const candidateService = new CandidateService();
  const applicationService = new ApplicationService();
  const requisitionService = new RequisitionService();
  const userService = new UserService();

  router.post(
    '/',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const createdBy = (req as any)?.user?.email ?? '';
        const updatedBy = createdBy;
        const {
          name,
          email,
          phone,
          skills,
          currentCTC,
          expectedCTC,
          noticePeriod,
          currentLocation,
          permanentLocation,
          experience,
          resumeFileKey,
          source,
          recruiterRemark = null,
        } = req.body;
        const errorValidation = candidateSchema?.validate(req.body);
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
        const data: ICandidates = {
          name: name,
          email: email,
          phone: phone,
          currentLocation: currentLocation,
          permanentLocation: permanentLocation,
          skills: skills,
          currentCTC: currentCTC,
          expectedCTC: expectedCTC,
          noticePeriod: noticePeriod,
          experience: experience,
          resumeFileKey: resumeFileKey,
          createdBy: createdBy,
          updatedBy: updatedBy,
          currentApplicationStatus: '',
          source,
          recruiterRemark: !recruiterRemark ? null : recruiterRemark,
        };
        const response = await candidateService.createCandidate(data);
        if (!response) {
          return res.error(
            'Error while creating Candidate profile',
            null,
            'INTERNAL_SERVER_ERROR',
            500,
          );
        }
        return res.success('Candidate added successfully!', response, 201);
      } catch (error: any) {
        next(error);
      }
    },
  );

  //creating an orchestration layer for candidate and application
  router.post(
    '/orchestrate',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      // const t = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance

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
            permanentLocation,
            currentLocation,
            skills,
            currentCTC,
            expectedCTC,
            noticePeriod,
            experience,
            resumeFileKey,
            source,
            recruiterRemark = null,
          } = errorValidation.value;

          const candidateData: ICandidates = {
            name,
            email,
            phone,
            permanentLocation,
            currentLocation,
            skills,
            currentCTC,
            expectedCTC,
            noticePeriod,
            experience,
            resumeFileKey,
            createdBy,
            updatedBy,
            candidateStatus: requisitionID
              ? candidateStatus.ACTIVE
              : candidateStatus.PENDING,
            requisitions: requisitionID ? [Number(requisitionID)] : undefined,
            currentApplicationStatus: '',
            source,
            recruiterRemark: !recruiterRemark ? null : recruiterRemark,
          };
          // console.log({recruiterRemark1:recruiterRemark})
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
            // await t.commit(); // Commit the transaction if everything is successful
            return res.success(
              'Candidate added successfully!',
              candidateResponse,
              201,
            );
          } else {
            // console.log({recruiterRemark})
            // If requisitionID is provided, create both candidate and application

            const getInterviewRoundsDetails =
              await requisitionService.getRequisitionById(requisitionID);
            const hiringManagerEmail =
              getInterviewRoundsDetails?.hiringManager ?? '';
            const requisitionTitle = getInterviewRoundsDetails?.title ?? '';
            const isScreeningRequired =
              getInterviewRoundsDetails?.isScreeningRequired ?? true;
            const interviewRounds =
              getInterviewRoundsDetails?.interviewRounds ?? [];
            const businessUnit = getInterviewRoundsDetails?.businessUnit ?? '';

            const buOwnerEmail =
              await requisitionService.getBusinessUnitEmail(businessUnit);
            if (userRole === roles.BU_OWNER && email !== buOwnerEmail) {
              return res.error('Unauthorized', null, 'CA-BU-01', 401);
            }
            if (
              getInterviewRoundsDetails?.requisitionStatus !==
              requisitionStatus.ACTIVE
            ) {
              throw {
                statusCode: 500,
                message: 'Application cannot be created at this state',
              };
            }
            // const candidateEmail = candidateDetails.email;
            const candidateID = candidateResponse.candidateID;
            // console.log({recruiterRemark})
            const applicationData = {
              requisitionID,
              interviewRounds: interviewRounds,
              candidateID,
              name,
              email,
              phone,
              currentCTC,
              expectedCTC,
              noticePeriod,
              resumeFileKey,
              permanentLocation,
              currentLocation,
              skills,
              experience,
              isInternalSourcing: false,
              applicationStatus: isScreeningRequired
                ? applicationStatus?.SCREENING ?? 'SCREENING'
                : applicationStatus?.SCREEN_SELECT ?? 'SCREEN_SELECT',
              createdBy,
              updatedBy: createdBy,
              source,
              recruiterRemark: !recruiterRemark ? null : recruiterRemark,
            };
            // console.log({applicationData})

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
            // console.log({updatedCurrentApplicationStatus})
            if (!updatedCurrentApplicationStatus) {
              throw Error(
                'Error in updating currentApplicationStatus of candidate',
              );
            }
            // const updatedCandidateDetails = await candidateService.updateRequisitionsOfCandidate(candidateID as any,requisitionID)
            // console.log(updatedCandidateDetails)
            // await t.commit(); // Commit the transaction if everything is successful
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
                });
              const emailSubject = 'New application screening details';
              if (envConfiguration.ENVIRONMENT !== 'development') {
                sendEmail(
                  hiringManagerEmail,
                  emailSubject,
                  emailBodyForManager,
                );
              }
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

        // const getCandidateDetails =await candidateService.getCandidateDetails(candidateID);
        const getCandidateDetails =
          await candidateService.getCandidateAndApplications(candidateID, role);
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
          permanentLocation,
          currentLocation,
          skills,
          currentCTC,
          expectedCTC,
          noticePeriod,
          experience,
          resumeFileKey,
          source,
          recruiterRemark,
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
          permanentLocation,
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
        };
        const updatedCandidateDetails = await candidateService.updateCandidate(
          candidateID,
          data,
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
        const updatedBy = (req as any)?.user?.email ?? '';
        const result = await candidateService.deleteCandidate(
          candidateID,
          updatedBy,
        );

        return res.success(result as any, { candidateID: candidateID }, 200);
      } catch (error: any) {
        next(error);
      }
    },
  );
  return router;
}

export default candidate;
