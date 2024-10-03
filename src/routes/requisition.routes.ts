import { NextFunction, Request, Response, Router } from 'express';
import { envConfiguration } from '../configs/env.config';
import { IClients } from '../database/models/client';
import { IRequisition } from '../database/models/Requisition.models';
import { UserAttributes } from '../database/models/User.models';
import ApplicationService from '../services/Application.service';
import ClientService from '../services/Client.service';
import InterviewService from '../services/Interview.service';
import RequisitionService from '../services/Requisition.service';
import TagService from '../services/Tags.service';
import UserService from '../services/User.service';
import {
  createPresignedURLForRequisition,
  getS3DocumentURL,
} from '../utils/aws.utils';
import {
  approvalStatus,
  requisitionStatus,
  roles,
} from '../utils/constants.utils';
import { getEmailTemplateForHeadHrToAddRecruiters } from '../utils/mailTemplates';
import { sendEmail, sendEmails } from '../utils/sendMail.utils';
import {
  headHRApprovalSchema,
  statusSchema,
} from '../validations/requisition.validations';
import {
  closeSchema,
  emailSchema,
  requisitionCloseReasonSchema,
  requisitionSchema,
  requisitionSchemaUpdate,
  requisitionUpdateAllSchema,
} from '../validations/requisitions.validations';

const { sequelize } = require('../../models/index');

function requisition() {
  const router = Router();
  const service = new RequisitionService();
  const applicationService = new ApplicationService();
  const clientService = new ClientService();
  const userService = new UserService();
  const tagService = new TagService();
  const interviewService = new InterviewService();

  router.get(
    '/createPresignedURL',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const getPresignedResponse = await createPresignedURLForRequisition();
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
    '/:requisitionID',
    async (req: Request, res: Response, next: NextFunction) => {
      //to get the details of each requisition by id.
      try {
        const role = (req as any)?.user?.role ?? '';
        const userEmail = (req as any)?.user?.email ?? '';
        const requisitionID: string = req?.params?.requisitionID ?? '';
        const isSearchingForClone: boolean = req?.query?.clone === 'true';
        let response: IRequisition | undefined;
        // if (role === roles.PANELIST) {
        //   return res.error('Forbidden', null, 'RQ-GE-1', 403);
        // }
        if (isSearchingForClone === true) {
          response = await service.getRequisitionById(requisitionID); //get the requisition details
        } else {
          response = await service.getRequisitionByIdForIndividualRoles(
            requisitionID,
            role,
            userEmail,
          );
        }

        if (!response) {
          return res.error('No such requisition found', null, 'RR-GRID-1', 400);
        } else {
          // console.log(response.requisitionID)
          const numberOfApplications =
            await applicationService.readNumberOfApplicationsByRequisitionID(
              response?.requisitionID ?? ('' as string),
            );
          response.dataValues.numberOfApplications = numberOfApplications;
        }
        return res.success('Job requisition fetched successfully', response);
      } catch (err: any) {
        // console.log({err})
        next(err);
      }
    },
  );

  router.patch(
    '/:requisitionID',
    async (req: Request, res: Response, next: NextFunction) => {
      //to update the verification status of the requisition
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const email: string = user?.email ?? '';
        const requisitionID: string = req?.params?.requisitionID ?? '';
        let error, value;

        if (role === roles.HEAD_HR) {
          ({ error, value } = headHRApprovalSchema.validate(req?.body));
        } else {
          const validationResult = statusSchema.validate(req?.body);
          error = validationResult.error;
          value = validationResult.value;
        }

        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          return res.error(
            'Please enter a correct verification status',
            errorData,
            'REQUISITION-PATCH-JOI-1',
            400,
          );
        }
        const { status, message, hrRecruiters } = value ?? {
          status: '',
          message: '',
          hrRecruiters: null,
        };
        const response: IRequisition | undefined | string =
          await service.updateStatus(
            requisitionID,
            status,
            role,
            email,
            message,
          );
        if (role === roles.HEAD_HR && status === approvalStatus.APPROVED) {
          const requisitionUpdatedBy = email;
          const assignHrRecruiterResponse: IRequisition | string | undefined =
            await service.assignHrRecruiterOnApprovingRequisition(
              requisitionID,
              hrRecruiters,
              requisitionUpdatedBy,
            );
          // console.log(assignHrRecruiterResponse)
          if (typeof assignHrRecruiterResponse === 'string') {
            return res.error(
              assignHrRecruiterResponse,
              undefined,
              'RR-HR-ASSIGN-3-1',
              500,
            );
          }
          if (typeof assignHrRecruiterResponse === 'undefined') {
            return res.error(
              'Requisition with this ID not found',
              undefined,
              'RR-HR-ASSIGN-4-1',
              404,
            );
          }
          return res.success(
            'Requisition status updated and HR-Recruiter assigned successfully',
            assignHrRecruiterResponse,
          );
        }

        if (response === undefined) {
          //when no requisition present and we are updating
          return res.error(
            'Requisition with this ID not found',
            {},
            undefined,
            400,
          );
        }
        if (typeof response === 'string') {
          return res.error(response, undefined, undefined, 409);
        }

        return res.success('Requisition status updated successfully', response);
      } catch (err: any) {
        next(err);
      }
    },
  );
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    //to create a requisition and store it in the database
    const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
    try {
      const user: any = req?.user ?? '';
      const email: string = user?.email ?? '';
      const role = user?.role ?? '';

      if (role === roles.PANELIST) {
        await transaction.rollback(); // Rollback the transaction if there is an error
        return res.error(
          "You don't have access to create requisition",
          undefined,
          undefined,
          403,
        );
      }
      const { error, value } = requisitionSchema.validate(req?.body); //joi validations for userInput
      if (error) {
        const errorData = error.details.map((detail) => detail.message);
        await transaction.rollback(); // Rollback the transaction if there is an error
        return res.error(
          'The request body is invalid or missing required fields',
          errorData,
          'REQUISITION-POST',
          400,
        );
      }
      const {
        jobDescriptionFileKey,
        band,
        grade,
        skills,
        businessUnit,
        panelists,
        interviewRounds,
        location,
        minExperience,
        maxExperience,
        requisitionStory,
        designation,
        isScreeningRequired,
        totalToJoin,
        priority,
        screeners,
      } = value ?? {
        jobDescriptionFileKey: { key: '', type: '' },
        band: '',
        requisitionStory: null,
        grade: '',
        skills: [],
        businessUnit: '',
        panelists: [],
        interviewRounds: [],
        location: '',
        minExperience: 0,
        maxExperience: 0,
        designation: '',
        isScreeningRequired: true,
        totalToJoin: 1,
        priority: 0,
        screeners: [],
      };
      let { hiringManager, client, project, tags, title } = value ?? {
        hiringManager: '',
        client: '',
        project: '',
        tags: null,
        title: '',
      };

      const buDetails = await service.getNameAndEmailOfBuOwner(businessUnit);
      // console.log({ buDetails });
      // const { email: buEmails } = buDetails as UserAttributes;

      const buEmails = buDetails.map(
        (buDetail: { name: string; email: string; role: string }) => {
          return buDetail.email;
        },
      );

      if (role === roles.HIRING_MANAGER) {
        hiringManager = email;
      } else if (!hiringManager) {
        await transaction.rollback(); // Rollback the transaction if there is an error
        return res.error(
          'Missing hiring manager field',
          null,
          'RQ-POST-1',
          400,
        );
      }
      // console.log({client,project})
      client = client.toLowerCase();
      project = project.toLowerCase();
      //to get all the clients from the clients table
      // console.log({client,project})
      // console.log({tags})
      if (Array.isArray(tags)) tags = tags.map((tag: any) => tag.toLowerCase());

      //console.log({tags})
      const requisitionObject: Partial<IRequisition> = {
        jobDescriptionFileKey,
        hiringManager,
        band,
        grade,
        title: !title ? designation.trim() : title.trim(),
        skills,
        businessUnit,
        panelists,
        interviewRounds,
        location,
        minExperience,
        maxExperience,
        buApprovalStatus: 'PENDING',
        hrApprovalStatus: 'PENDING',
        financeApprovalStatus: 'PENDING',
        createdBy: email,
        updatedBy: email,
        requisitionStory,
        designation,
        client,
        project,
        isScreeningRequired,
        tags: !tags ? [] : tags,
        totalToJoin,
        priority,
        screeners,
      };

      // if (role === roles.BU_OWNER && buEmail === email) {
      //   requisitionObject.buApprovalStatus = 'APPROVED';
      // }
      // if (role === roles.HEAD_HR) {
      //   requisitionObject.hrApprovalStatus = 'APPROVED';
      //   if (buEmail === user.email) {
      //     requisitionObject.buApprovalStatus = 'APPROVED';
      //   }
      // }
      // if (role === roles.FINANCE) {
      //   requisitionObject.financeApprovalStatus = 'APPROVED';
      //   if (buEmail === user.email) {
      //     requisitionObject.buApprovalStatus = 'APPROVED';
      //   }
      // }
      // console.log({ buEmails });
      if (buEmails.includes(user.email)) {
        requisitionObject.buApprovalStatus = 'APPROVED';
        requisitionObject.requisitionStatus = 'ACTIVE';
      }

      requisitionObject.financeApprovalStatus = 'APPROVED';
      requisitionObject.hrApprovalStatus = 'APPROVED';

      // console.log(requisitionObject)
      const existingClientDetails = await clientService.readByClient(client);
      if (existingClientDetails) {
        const projects: string[] = existingClientDetails?.projects ?? [];
        if (!projects.includes(project)) {
          await clientService.addProjectToExistingClient(
            client,
            project,
            transaction,
          );
        }
      } else {
        const clientInput: IClients = {
          client,
          projects: [project],
        };
        // console.log({clientInput})
        await clientService.create(clientInput, transaction);
      }

      // console.log({panelists})
      let emailsOfAllUsers = await userService.getAllUserEmails();
      // console.log(emailsOfAllUsers)
      emailsOfAllUsers = new Set(emailsOfAllUsers);
      // console.log(typeof emailsOfAllUsers)
      // console.log({emails:[...panelists,...screeners]})
      const uniquePanelistAndScreeners = [
        ...new Set([...panelists, ...screeners]),
      ];
      // console.log({uniquePanelistAndScreeners})
      for (const userEmail of uniquePanelistAndScreeners) {
        if (!emailsOfAllUsers.has(userEmail)) {
          const loggedInUser = email;
          // Add the panelist to the user table
          await userService.addPanelistFromRequisition(
            userEmail,
            transaction,
            loggedInUser,
          );
        }
      }
      title = !title ? designation.trim() : title.trim();
      // console.log({title})
      if (title.trim() !== '') {
        service.addTitleFromRequisition(title.trim());
      }
      if (tags) {
        let allTags: any = await tagService.readAllTags();
        // console.log(allTags)
        // console.log({tagsInput:tags})
        allTags = new Set(allTags);
        for (const tag of tags) {
          if (!allTags.has(tag)) {
            // Add the tag to the Tags table
            await tagService.createOne(tag, transaction);
          }
        }
      }

      const response: IRequisition = await service.create(
        requisitionObject,
        transaction,
      );

      // send Mail to the HR,BU,Finance
      const HiringManagerDetails =
        await service.getDetailsOfHiringManager(hiringManager);
      const HEAD_HRDetails = await service.getDetails(roles.HEAD_HR);
      const FINANCEDetails = await service.getDetails(roles.FINANCE);

      const userDetails = [
        HiringManagerDetails,
        buDetails,
        HEAD_HRDetails,
        FINANCEDetails,
      ] as UserAttributes[];
      //TODO: update mail template for multiple BU owner
      let defaultMailForRoleFinance = [
        userDetails[0],
        userDetails[1],
        userDetails[2],
      ];
      let defaultMailForRoleHRHead = [
        userDetails[0],
        userDetails[1],
        userDetails[3],
      ];
      if (buEmails.includes(user.email) && role === roles.FINANCE) {
        defaultMailForRoleFinance = [userDetails[0], userDetails[2]];
      }
      if (buEmails.includes(user.email) && role === roles.HEAD_HR) {
        defaultMailForRoleHRHead = [userDetails[0], userDetails[3]];
      }

      const emailDetailsMap = {
        [roles.HIRING_MANAGER]: [
          userDetails[1],
          userDetails[2],
          userDetails[3],
        ],
        [roles.HR_RECRUITER]: [
          userDetails[0],
          userDetails[1],
          userDetails[2],
          userDetails[3],
        ],
        [roles.BU_OWNER]: [userDetails[0], userDetails[2], userDetails[3]],
        [roles.HEAD_HR]: defaultMailForRoleHRHead,
        [roles.FINANCE]: defaultMailForRoleFinance,
      };

      // const emailDetails = emailDetailsMap[role];

      let emailDetails: UserAttributes[] = [];
      if (!buEmails.includes(user.email)) {
        emailDetails = buDetails;
      }

      // console.log({ emailDetails: JSON.parse(JSON.stringify(emailDetails)) });
      if (
        envConfiguration.ENVIRONMENT !== envConfiguration.DEV_ENVIRONMENT_NAME
      ) {
        sendEmails(emailDetails, response); //and this too
        const mailTemplateForHeadHR = getEmailTemplateForHeadHrToAddRecruiters(
          HEAD_HRDetails as UserAttributes,
          response,
        );
        const headHREmailSubject = `Action Required: Add Recruiters to New Requisition (RQ-${response.requisitionID})`;
        sendEmail(
          (HEAD_HRDetails as UserAttributes).email,
          headHREmailSubject,
          mailTemplateForHeadHR,
        );
      }
      await transaction.commit(); // Commit the transaction if everything is successful
      return res.success(
        'Job requisition created successfully.',
        response,
        201,
      );
    } catch (err: any) {
      await transaction.rollback(); // Rollback the transaction if there is an error
      next(err);
    }
  });

  router.delete(
    '/:requisitionID',
    async (req: Request, res: Response, next: NextFunction) => {
      //to delete a requisition. This can be done by the person who created the requisition
      try {
        const user: any = req?.user ?? '';
        const email: string = user?.email ?? '';
        const role = user?.role ?? '';
        const requisitionID: string = req?.params?.requisitionID ?? '';
        if (role === roles.PANELIST) {
          return res.error(
            'You do not have access to delete requisition',
            undefined,
            'RR-DELETE-ID-1',
            403,
          );
        }
        const response: IRequisition | string = await service.deleteByID(
          requisitionID,
          email,
        );

        if (typeof response === 'string') {
          return res.success(response, {});
        }

        return res.success('Job requisition deleted successfully', response);
      } catch (err: any) {
        next(err);
      }
    },
  );

  router.put('/', async (req: Request, res: Response, next: NextFunction) => {
    //to update te details of a requisition
    const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
    try {
      const user: any = req?.user ?? '';
      const email: string = user?.email ?? '';
      const role = user?.role ?? '';
      const requisitionID: string = req?.body?.requisitionID ?? '';
      if (role !== roles.PANELIST) {
        const { error, value } = requisitionSchemaUpdate.validate(req?.body, {
          allowUnknown: true,
        }); //joi validations for userInput
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'The request body is invalid or missing required fields',
            errorData,
            'REQUISITION-PUT-1',
            400,
          );
        }
        const {
          jobDescriptionFileKey,
          band,
          grade,
          skills,
          businessUnit,
          panelists,
          interviewRounds,
          location,
          minExperience,
          maxExperience,
          hiringManager,
          hrRecruiters,
          requisitionStory,
          designation,
          isScreeningRequired,
          totalToJoin,
          priority,
          screeners,
        } = value ?? {
          jobDescriptionFileKey: { key: '', type: '' },
          band: '',
          grade: '',
          title: '',
          skills: [],
          businessUnit: '',
          panelists: [],
          interviewRounds: [],
          location: '',
          minExperience: 0,
          maxExperience: 0,
          hiringManager: null,
          hrRecruiters: null,
          requisitionStory: null,
          designation: '',
          isScreeningRequired: true,
          totalToJoin: 1,
          priority: 0,
          screeners: [],
        };

        let { client, project, title, tags } = value ?? {
          client: '',
          project: '',
          title: '',
          tags: null,
        };

        client = client.toLowerCase();
        project = project.toLowerCase();
        // console.log({client,project})
        // tags = tags.map((tag:any)=>tag.toLowerCase())
        //console.log({tags})
        if (Array.isArray(tags))
          tags = tags.map((tag: any) => tag.toLowerCase());

        //console.log({tags})

        if (!title) {
          title = designation ?? '';
        }
        const existingClientDetails = await clientService.readByClient(client);
        if (existingClientDetails) {
          const projects: string[] = existingClientDetails?.projects ?? [];
          if (!projects.includes(project)) {
            await clientService.addProjectToExistingClient(
              client,
              project,
              transaction,
            );
          }
        } else {
          const clientInput: IClients = {
            client,
            projects: [project],
          };
          // console.log({clientInput})
          await clientService.create(clientInput, transaction);
        }
        const requisitionObject = {
          jobDescriptionFileKey,
          band,
          grade,
          title: title?.trim(),
          skills,
          businessUnit,
          panelists,
          interviewRounds,
          location,
          minExperience,
          maxExperience,
          hiringManager,
          hrRecruiters,
          updatedBy: email,
          requisitionStory,
          designation,
          client,
          project,
          isScreeningRequired,
          tags: !tags ? [] : tags,
          totalToJoin,
          priority,
          screeners,
        };
        if (role === roles.HIRING_MANAGER)
          requisitionObject.hiringManager = email;

        // console.log({panelists})
        let emailsOfAllUsers = await userService.getAllUserEmails();
        // console.log(emailsOfAllUsers)
        emailsOfAllUsers = new Set(emailsOfAllUsers);
        const uniquePanelistAndScreeners = [
          ...new Set([...panelists, ...screeners]),
        ];
        // console.log({uniquePanelistAndScreeners})
        for (const userEmail of uniquePanelistAndScreeners) {
          if (!emailsOfAllUsers.has(userEmail)) {
            const loggedInUser = email;
            // Add the panelist to the user table
            await userService.addPanelistFromRequisition(
              userEmail,
              transaction,
              loggedInUser,
            );
          }
        }
        // console.log({title})
        if (title.trim() !== '') {
          service.addTitleFromRequisition(title?.trim());
        }
        if (tags) {
          let allTags: any = await tagService.readAllTags();
          // console.log(allTags)
          // console.log({tagsInput:tags})
          allTags = new Set(allTags);
          for (const tag of tags) {
            if (!allTags.has(tag)) {
              // Add the tag to the Tags table
              await tagService.createOne(tag, transaction);
            }
          }
        }

        const response: IRequisition | string = await service.updateByID(
          requisitionID,
          requisitionObject,
          email,
          transaction,
        );

        if (typeof response === 'string') {
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.success(response, {});
        }
        await transaction.commit(); // Commit the transaction if everything is successful
        return res.success(
          'Job requisition updated successfully',
          response,
          200,
        );
      } else {
        await transaction.rollback(); // Rollback the transaction if there is an error
        return res.error(
          'You do not have access to update requisition',
          undefined,
          undefined,
          403,
        );
      }
    } catch (err: any) {
      await transaction.rollback(); // Rollback the transaction if there is an error
      next(err);
    }
  });

  //Api for updating all the details by everyone except panelist
  router.put(
    '/all/:requisitionID',
    async (req: Request, res: Response, next: NextFunction) => {
      //to update te details of a requisition
      const transaction = await sequelize.transaction(); // Assuming you are using Sequelize and have a sequelize instance
      try {
        const user: any = req?.user ?? '';
        const email: string = user?.email ?? '';
        const role = user?.role ?? '';
        const requisitionID: string = req?.params?.requisitionID ?? '';
        if (![roles.ADMIN, roles.BU_OWNER].includes(role)) {
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'You do not have access to update requisition',
            undefined,
            undefined,
            403,
          );
        }
        const { error, value } = requisitionUpdateAllSchema.validate(
          req?.body,
          {
            allowUnknown: true,
          },
        ); //joi validations for userInput
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'The request body is invalid or missing required fields',
            errorData,
            'REQUISITION-PUT',
            400,
          );
        }
        const {
          jobDescriptionFileKey,
          band,
          grade,
          skills,
          panelists,
          location,
          minExperience,
          maxExperience,
          requisitionStory,
          designation,
          isScreeningRequired,
          totalToJoin,
          priority,
          screeners,
          hrRecruiters,
        } = value ?? {
          jobDescriptionFileKey: { key: '', type: '' },
          band: '',
          requisitionStory: null,
          grade: '',
          skills: [],
          businessUnit: '',
          panelists: [],
          location: '',
          minExperience: 0,
          maxExperience: 0,
          designation: '',
          isScreeningRequired: true,
          totalToJoin: 1,
          priority: 0,
          screeners: [],
          hrRecruiters: null,
        };
        let { hiringManager, client, project, tags, title } = value ?? {
          hiringManager: '',
          client: '',
          project: '',
          tags: null,
          title: '',
        };
        if (Array.isArray(tags))
          tags = tags.map((tag: any) => tag.toLowerCase());

        client = client.toLowerCase();
        project = project.toLowerCase();

        const existingClientDetails = await clientService.readByClient(client);
        if (existingClientDetails) {
          const projects: string[] = existingClientDetails?.projects ?? [];
          if (!projects.includes(project)) {
            await clientService.addProjectToExistingClient(
              client,
              project,
              transaction,
            );
          }
        } else {
          const clientInput: IClients = {
            client,
            projects: [project],
          };
          await clientService.create(clientInput, transaction);
        }

        let emailsOfAllUsers = await userService.getAllUserEmails();
        emailsOfAllUsers = new Set(emailsOfAllUsers);

        const uniquePanelistAndScreeners = [
          ...new Set([...panelists, ...screeners]),
        ];
        for (const userEmail of uniquePanelistAndScreeners) {
          if (!emailsOfAllUsers.has(userEmail)) {
            const loggedInUser = email;
            // Add the panelist to the user table
            await userService.addPanelistFromRequisition(
              userEmail,
              transaction,
              loggedInUser,
            );
          }
        }
        if (tags) {
          let allTags: any = await tagService.readAllTags();

          allTags = new Set(allTags);
          for (const tag of tags) {
            if (!allTags.has(tag)) {
              // Add the tag to the Tags table
              await tagService.createOne(tag, transaction);
            }
          }
        }

        const requisitionObject: Partial<IRequisition> = {
          jobDescriptionFileKey,
          hiringManager,
          band,
          grade,
          title: !title ? designation.trim() : title.trim(),
          skills,
          panelists,
          location,
          minExperience,
          maxExperience,
          updatedBy: email,
          requisitionStory,
          designation,
          client,
          project,
          isScreeningRequired,
          tags: !tags ? [] : tags,
          totalToJoin: totalToJoin ?? 1,
          priority,
          screeners,
          hrRecruiters,
        };

        const response: IRequisition | string = await service.updateAllByID(
          requisitionID as unknown as number,
          requisitionObject,
          role,
          email,
          transaction,
        );
        if (response) {
        }
        await transaction.commit(); // Commit the transaction if everything is successful

        return res.success(
          'Job requisition updated successfully',
          response,
          200,
        );
      } catch (err: any) {
        await transaction.rollback(); // Rollback the transaction if there is an error
        next(err);
      }
    },
  );

  router.get(
    '/:requisitionID/jobDescription',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        // console.log({ key: req?.body?.key ?? '' });
        const requisitionID: string = req?.params?.requisitionID ?? '';
        const getRequisitionDetails =
          await service.getRequisitionDetails(requisitionID);
        let key = req?.body?.key ?? '';
        // console.log(getRequisitionDetails)
        if (
          getRequisitionDetails &&
          'jobDescriptionFileKey' in getRequisitionDetails
        ) {
          key = getRequisitionDetails?.jobDescriptionFileKey?.key;
        }
        const getPresignedResponse = await getS3DocumentURL({
          Key: key,
        });
        const data = {
          presignedURL: getPresignedResponse.data,
        };
        res.success('Successfully created presigned url', data, 200);
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    '/:requisitionID/hr-assignments',
    async (req: Request, res: Response, next: NextFunction) => {
      //now this route will be used by HEAD_HR to assign Hr-recruiter to a requisiiton after he/she has created it
      try {
        const requisitionID = req?.params?.requisitionID ?? '';
        const user: any = req?.user ?? '';
        const requisitionUpdatedBy: string = user?.email ?? '';
        const role: string = user?.role ?? '';
        const { error, value } = emailSchema.validate(req?.body); //joi validations for userInput
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          return res.error(
            'Mandatory fields missing',
            errorData,
            'RR-HR-ASSIGN-1',
            400,
          );
        }

        const { hrRecruiters } = value ?? { hrRecruiters: null };

        if (![roles.HEAD_HR, roles.ADMIN].includes(role)) {
          return res.error(
            'You do not have access to update requisition',
            undefined,
            'RR-HR-ASSIGN-2',
            403,
          );
        }
        const response: IRequisition | string | undefined =
          await service.assignHrRecruiter(
            requisitionID,
            hrRecruiters,
            requisitionUpdatedBy,
          );

        if (typeof response === 'string') {
          return res.error(response, undefined, 'RR-HR-ASSIGN-3', 500);
        }
        if (typeof response === 'undefined') {
          return res.error(
            'Requisition with this ID not found',
            undefined,
            'RR-HR-ASSIGN-4',
            404,
          );
        }
        return res.success('HR-Recruiter assigned successfully', response);
      } catch (err) {
        next(err);
      }
    },
  );
  router.patch(
    '/:requisitionID/cancel',
    async (req: Request, res: Response, next: NextFunction) => {
      //to close a requisition with reason
      const transaction = await sequelize.transaction();
      try {
        const user: any = req?.user ?? '';
        const email: string = user?.email ?? '';
        const role = user?.role ?? '';
        if (role === roles.PANELIST) {
          throw {
            statusCode: 403,
            message: 'Forbidden to access this route',
          };
        }
        const requisitionID: string = req?.params?.requisitionID ?? '';
        const { error, value } = closeSchema.validate(req?.body); //joi validations for userInput
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          await transaction.rollback(); // Rollback the transaction if there is an error
          return res.error(
            'The request body is invalid or missing required fields',
            errorData,
            'REQUISITION-CLOSE-1',
            400,
          );
        }
        const { reason } = value ?? { reason: '' };
        const response = await service.cancelRequisition(
          requisitionID,
          reason,
          email,
          role,
          transaction,
        );
        // console.log(response);
        await transaction.commit();
        return res.success('Requisition cancelled Successfully', response);
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  router.patch(
    '/:requisitionID/close',
    async (req: Request, res: Response, next: NextFunction) => {
      //to close a requisition with reason
      //TODO: add transaction to this
      try {
        const user: any = req?.user ?? '';
        const email: string = user?.email ?? '';
        const role = user?.role ?? '';
        if (role === roles.PANELIST) {
          throw {
            statusCode: 403,
            message: 'Forbidden to access this route',
          };
        }
        const { error, value } = requisitionCloseReasonSchema.validate(
          req?.body,
        ); //joi validations for userInput
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          return res.error(
            'The request body is invalid or missing required fields',
            errorData,
            'RQ-CL-1',
            400,
          );
        }
        const requisitionID: string = req?.params?.requisitionID ?? '';
        const requisitionDetails =
          await service.getRequisitionById(requisitionID);
        if (!requisitionDetails) {
          return res.error('No such requisition found', null, 'RQ-CL-2', 400);
        }
        const assignedHrRecruiters = requisitionDetails?.hrRecruiters ?? [];
        const hiringManager = requisitionDetails?.hiringManager ?? '';
        const businessUnit = requisitionDetails?.businessUnit ?? '';
        const businessUnitsOfRequestedUser =
          await service.getBuNamesByEmail(email);
        const joinedApplications = requisitionDetails?.joinedApplications ?? [];
        const businessUnitsOfUser = businessUnitsOfRequestedUser.map(
          (buObject) => {
            return buObject?.businessUnit ?? '';
          },
        );
        if (
          [
            requisitionStatus.CLOSED,
            requisitionStatus.CANCELLED,
            requisitionStatus.REJECTED,
          ].includes(requisitionDetails?.requisitionStatus ?? '')
        ) {
          return res.error('Unable to close requisition', null, 'RQ-CL-7', 500);
        }
        if (
          (role === roles.HR_RECRUITER &&
            assignedHrRecruiters.includes(email)) ||
          (role === roles.HIRING_MANAGER && hiringManager === email) ||
          ([roles.FINANCE, roles.HEAD_HR, roles.BU_OWNER].includes(role) &&
            businessUnitsOfUser.includes(businessUnit)) ||
          role === roles.ADMIN
        ) {
          const { terminationReason } = value ?? { terminationReason: '' };
          const updateRequisition = await service.closedStatus(
            requisitionID as any,
            requisitionStatus.CLOSED,
            email,
            terminationReason,
          );
          if (!updateRequisition) {
            return res.error(
              'Error in updating Requisition',
              null,
              'RQ-CL-3',
              500,
            );
          }
          //update the candidateStatus to pending for remaining candidates

          const updateOtherApplicantStatus =
            await applicationService.updateStatusToCloseForRemainingApplicant(
              requisitionID.toString(),
              joinedApplications as number[],
              email,
            );

          if (!updateOtherApplicantStatus)
            return res.error(
              'Unable to cancel the remaining applicant',
              null,
              'RQ-CL-4',
              500,
            );

          const cancelOtherRemainingInterview =
            await interviewService.cancelInterviewWithoutTransaction(
              requisitionID,
              email,
            );
          if (!cancelOtherRemainingInterview) {
            return res.error(
              'Unable to cancel the remaining interview',
              null,
              'RQ-CL-5',
              500,
            );
          }
          return res.success('Requisition closed successfully', null, 200);
        } else {
          return res.error('Insufficient permission', null, 'RQ-CL-6', 500);
        }
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default requisition;
