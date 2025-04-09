import { ITitles } from 'database/models/title';
import { NextFunction, Request, Response, Router } from 'express';
import { Op } from 'sequelize';
import { envConfiguration } from '../configs/env.config';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import { ILocation } from '../database/models/Location.models';
import ApplicationService from '../services/Application.service';
import CandidateService from '../services/Candidate.service';
import ClientService from '../services/Client.service';
import RequisitionService from '../services/Requisition.service';
import SkillService from '../services/Skill.service';
import SourceService from '../services/Source.service';
import TagService from '../services/Tags.service';
import UserService from '../services/User.service';
import { userAllowedAttributes } from '../utils/allowedAttributes.utils';
import { getS3DocumentURL } from '../utils/aws.utils';
import { roles as allRoles, roles } from '../utils/constants.utils';
import {
  getResourceProjectionAttributesAccordingToRole,
  restructureSearchQuery,
} from '../utils/functions.utils';
import { IUser } from '../utils/interfaces';
import { jwtSign } from '../utils/jwt.utils';
import { questionnaireValidations } from '../validations/questionnaire.validations';
import { skillSchema } from '../validations/skills.validations';
import { sourceSchema } from '../validations/source.validations';
const { sequelize } = require('../../models/index');

const {
  Skills,
  JobDetails,
  BusinessUnit,
  Location,
  User,
  Title,
} = require('../database/modelDefinitions');

function masterRoutes() {
  const router = Router();
  const userService = new UserService();
  const clientService = new ClientService();
  const skillService = new SkillService();
  const tagService = new TagService();
  const sourceService = new SourceService();
  const requisitionService: RequisitionService = new RequisitionService();
  const candidateService: CandidateService = new CandidateService();
  const applicationService: ApplicationService = new ApplicationService();

  router.get(
    '/skills',

    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { searchQuery } = req?.query ?? { searchQuery: '' };
        if (searchQuery) {
          const response = await skillService.getSkillsBySearchQuery(
            searchQuery as string,
          );
          const skillData = response?.map(
            (skillIndex: any) => skillIndex?.skill,
          );

          res.status(200).json({
            success: true,
            message: 'Skills fetched successfully',
            skills: skillData,
          });
        } else {
          const skills = (await Skills.findAll({
            order: [['skill', 'ASC']],
          })) as any[];
          const skillData = skills?.map((skillIndex) => skillIndex?.skill);
          res.status(200).json({
            success: true,
            message: 'Skills fetched successfully',
            skills: skillData,
          });
        }
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/proxy',

    async (req: Request, res: Response, next: NextFunction) => {
      try {
        // you will need to install via 'npm install jsonwebtoken' or in your package.json

        var METABASE_SITE_URL = envConfiguration.METABASE_SITE_URL;
        var METABASE_SECRET_KEY = envConfiguration.METABASE_SECRET_KEY;

        var payload = {
          resource: { dashboard: 14 },
          params: {},
          exp: Math.round(Date.now() / 1000) + 50 * 60, // 50 minute expiration
        };
        var token = jwtSign(payload, METABASE_SECRET_KEY);

        var iframeUrl =
          METABASE_SITE_URL +
          '/embed/dashboard/' +
          token +
          '#bordered=true&titled=true';
        return res.success('data', iframeUrl);
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    '/skills',

    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { error, value } = skillSchema.validate(req?.body); //joi validations for userInput
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          return res.error(
            'The request body is invalid or missing required fields',
            errorData,
            'M-POST-1',
            400,
          );
        }
        const { skill, aliases } = value ?? { skill: '', aliases: [] };
        const response = await skillService.create(skill, aliases);
        return res.success('Skill added successfully', response);
      } catch (error) {
        next(error);
      }
    },
  );

  router.get('/jobDetails', async (req: Request, res: Response) => {
    try {
      const { searchQuery } = req?.query ?? { searchQuery: '' };
      if (searchQuery) {
        const response = await JobDetails.findAll({
          where: {
            designation: { [Op.iLike]: `%${searchQuery}%` },
          },
          order: [['designation', 'ASC']], // Sort by designation in ascending order
        });
        res.status(200).json({
          success: true,
          message: 'Job Details fetched successfully',
          jobDetails: response,
        });
      } else {
        const jobDetails = await JobDetails.findAll({
          order: [['designation', 'ASC']], // Sort by designation in ascending order
        });
        res.status(200).json({
          success: true,
          message: 'Job Details fetched successfully',
          jobDetails,
        });
      }
    } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.get('/businessUnits', async (req: Request, res: Response) => {
    try {
      const { searchQuery } = req?.query ?? { searchQuery: '' };
      if (searchQuery) {
        const response = await BusinessUnit.findAll({
          where: {
            businessUnit: { [Op.iLike]: `%${searchQuery}%` },
          },
          order: [['businessUnit', 'ASC']],
        });
        const businessUnitData = response.map(
          (businessUnitIndex: any) => businessUnitIndex.businessUnit,
        );

        res.status(200).json({
          success: true,
          message: 'Business Units fetched successfully',
          data: businessUnitData,
        });
      } else {
        const businessUnits = (await BusinessUnit.findAll({
          order: [['businessUnit', 'ASC']],
        })) as IBusinessUnit[];
        const businessUnitData = businessUnits.map(
          (businessUnitIndex) => businessUnitIndex.businessUnit,
        );
        res.status(200).json({
          success: true,
          message: 'Business Units fetched successfully',
          data: businessUnitData,
        });
      }
    } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.get('/locations', async (req: Request, res: Response) => {
    try {
      const { searchQuery } = req?.query ?? { searchQuery: '' };
      if (searchQuery) {
        const response = await Location.findAll({
          where: {
            location: { [Op.iLike]: `%${searchQuery}%` },
          },
          order: [['location', 'ASC']],
        });
        const locationData = response.map(
          (locationIndex: any) => locationIndex.location,
        );

        return res.status(200).json({
          success: true,
          message: 'Locations fetched successfully',
          data: locationData,
        });
      } else {
        const locations = (await Location.findAll({
          order: [['location', 'ASC']],
        })) as unknown as ILocation[];
        const locationData = locations.map(
          (locationIndex) => locationIndex.location,
        );
        return res.status(200).json({
          success: true,
          message: 'Locations fetched successfully',
          data: locationData,
        });
      }
    } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
  router.get('/titles', async (req: Request, res: Response) => {
    try {
      const { searchQuery } = req?.query ?? { searchQuery: '' };
      if (searchQuery) {
        const response = await Title.findAll({
          where: {
            title: { [Op.iLike]: `%${searchQuery}%` },
          },
          order: [['title', 'ASC']],
        });
        const titleData = response.map((titleIndex: any) => titleIndex.title);

        return res.status(200).json({
          success: true,
          message: 'Titles fetched successfully',
          data: titleData,
        });
      } else {
        const titles = (await Title.findAll({
          order: [['title', 'ASC']],
        })) as unknown as ITitles[];
        const titleData = titles.map((titleIndex) => titleIndex.title);
        return res.status(200).json({
          success: true,
          message: 'TItles fetched successfully',
          data: titleData,
        });
      }
    } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
  router.get('/users', async (req: Request, res: Response) => {
    const rolesParam: string = (req?.query?.roles as string) ?? '';
    const loggedInUserDetails: any = req?.user;
    const loggedInUserRole = loggedInUserDetails?.role ?? '';
    if (loggedInUserRole === allRoles.HR_OPS) {
      return res.status(200).json({
        success: true,
        message: 'No users found with the specified roles',
        data: { data: [], totalNoOfUsers: 0 },
      });
    }
    const { page = -1, pageSize = -1 } = req?.query ?? {
      page: -1,
      pageSize: -1,
    };
    let limit = 0;
    let offset = 0;
    const { f: attributes = null }: { f?: string[] | null } = req.query;
    const { searchQuery } = req?.query ?? { searchQuery: '' };

    const roles: string[] = rolesParam?.split(',');
    let clauses: Record<string, any> = {};
    if (searchQuery) {
      clauses = {
        where: {
          [Op.and]: [
            {
              role: {
                [Op.in]: roles,
              },
            },
            {
              email: {
                [Op.iLike]: `%${searchQuery}%`,
              },
            },
            {
              isUserValid: true,
            },
          ],
        },
        order: [['createdAt', 'DESC']],
        attributes: getResourceProjectionAttributesAccordingToRole(
          userAllowedAttributes,
          attributes,
          loggedInUserRole,
        ),
      };
    } else {
      clauses = {
        where: {
          [Op.and]: [
            {
              role: {
                [Op.in]: roles,
              },
            },
            {
              isUserValid: true,
            },
          ],
        },
        order: [['createdAt', 'DESC']],
        attributes: getResourceProjectionAttributesAccordingToRole(
          userAllowedAttributes,
          attributes,
          loggedInUserRole,
        ),
      };
    }
    const convertedPage = Number(page);
    const convertedPageSize = Number(pageSize);

    if (convertedPage >= 0 && convertedPageSize >= 0) {
      clauses['offset'] = convertedPage * convertedPageSize;
      clauses['limit'] = convertedPageSize;
    }
    try {
      const users = await User.findAll({
        ...clauses,
      });
      const clausesWithoutPageAndPageSize = { ...clauses };
      delete clausesWithoutPageAndPageSize.limit;
      delete clausesWithoutPageAndPageSize.offset;
      delete clausesWithoutPageAndPageSize.attributes;
      const counts = await User.count({ ...clausesWithoutPageAndPageSize });
      if (users.length === 0) {
        return res.status(200).json({
          success: true,
          message: 'No users found with the specified roles',
          data: { data: [], totalNoOfUsers: 0 },
        });
      }

      return res.status(200).json({
        success: true,
        data: { data: users, totalNoOfUsers: counts },
      });
    } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.get('/users/:role', async (req: Request, res: Response) => {
    //get user email and name for a given role
    try {
      const role: string = req?.params?.role ?? '';
      const { searchQuery } = req?.query ?? { searchQuery: '' };
      if (searchQuery) {
        const response = await User.findAll({
          where: {
            [Op.and]: [
              { role: role },
              {
                email: {
                  [Op.iLike]: `%${searchQuery}%`,
                },
              },
              { isUserValid: true },
            ],
          },
          order: [['email', 'ASC']],
          attributes: ['name', 'email'],
        });
        return res.status(200).json({
          success: true,
          message: 'Users fetched successfully',
          data: response,
        });
      } else {
        const users = await User.findAll({
          where: {
            role: role,
            isUserValid: true,
          },
          order: [['email', 'ASC']],
          attributes: ['name', 'email'],
        });

        if (users.length === 0) {
          return res.status(200).json({
            success: true,
            message: 'No users found with the specified role',
            data: [],
          });
        }

        return res.status(200).json({
          success: true,
          message: 'Users fetched successfully',
          data: users,
        });
      }
    } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.get(
    '/buDetails',

    async (req: Request, res: Response, next: NextFunction) => {
      //to get the name,email and businessunits of BU_OWNER
      try {
        const buDetails = await userService.getAllBusinessUnitDetails();
        return res.success(
          'Business Unit details fetched successfully',
          buDetails,
        );
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    '/clientDetails',

    async (req: Request, res: Response, next: NextFunction) => {
      //to get all the clients and projects
      try {
        const { searchQuery } = req?.query ?? { searchQuery: '' };
        if (searchQuery) {
          const response =
            await clientService.getAllClientsAndProjectsWithSearchQuery(
              searchQuery as string,
            );

          return res.success('Client details fetched successfully', response);
        } else {
          const clientDetails = await clientService.getAllClientsAndProjects();
          return res.success(
            'Client details fetched successfully',
            clientDetails,
          );
        }
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    '/clients',

    async (req: Request, res: Response, next: NextFunction) => {
      //to get all the clients and projects
      try {
        const { searchQuery } = req?.query ?? { searchQuery: '' };
        if (searchQuery) {
          const response = await clientService.getAllClients(
            searchQuery as string,
          );

          return res.success('Client details fetched successfully', response);
        } else {
          const clientDetails = await clientService.getAllClientsWihoutSearch();
          return res.success(
            'Client details fetched successfully',
            clientDetails,
          );
        }
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    '/tags',
    async (req: Request, res: Response, next: NextFunction) => {
      //to get all the tags
      try {
        const { searchQuery } = req?.query ?? { searchQuery: '' };
        if (searchQuery) {
          const allTags = await tagService.readAllTagsWithSearchQuery(
            searchQuery as string,
          );
          return res.success('Tags fetched successfully', allTags);
        } else {
          const allTags = await tagService.readAllTags();
          return res.success('Tags fetched successfully', allTags);
        }
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    '/sources',

    async (req: Request, res: Response, next: NextFunction) => {
      //to get all the sources
      try {
        const { searchQuery } = req?.query ?? { searchQuery: '' };
        if (searchQuery) {
          const allSources = await sourceService.getSourceWithSearchQuery(
            searchQuery as string,
          );
          return res.success('Sources fetched successfully', allSources);
        } else {
          const allSources = await sourceService.getAllSources();
          return res.success('Sources fetched successfully', allSources);
        }
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    '/source',

    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { error, value } = sourceSchema.validate(req?.body); //joi validations for userInput
        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          return res.error(
            'The request body is invalid or missing required fields',
            errorData,
            'M-POST-2',
            400,
          );
        }
        const { source } = value ?? { source: '' };
        const response = await sourceService.create(source);
        return res.success('Source added successfully', response);
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    '/search',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { role, email } = req.user as IUser;

        const searchQuery: string = (req?.query?.searchQuery as string) ?? '';

        if (searchQuery) {
          const requisitionResponse = await requisitionService.globalSearch(
            searchQuery,
            email,
            role,
          );
          const candidateResponse = await candidateService.globalSearch(
            searchQuery,
            email,
            role,
          );
          const userResponse = await userService.globalSearch(
            searchQuery,
            email,
            role,
          );

          const response = restructureSearchQuery(
            requisitionResponse,
            candidateResponse,
            userResponse,
            role,
          );
          return res.success('Fetched successfully', response);
        }
        return res.success('Fetched successfully', []);
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    '/file',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const fileKey: string = String(req?.query?.fileKey) ?? '';
        const getPresignedResponse = await getS3DocumentURL({
          Key: fileKey,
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

  router.get(
    '/reportees',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        // const { role, email } = req.user as IUser;
        const email: string = String(req?.query?.email) ?? '';

        const response = await userService.getAllReportees(email);
        res.success(
          'Reportees fetched successfully',
          [...response, email],
          200,
        );
      } catch (error) {
        res.success('Reportees fetched successfully', [], 200);
      }
    },
  );
  router.post(
    '/webhook',
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction();
      try {
        const { role, email } = req.user as IUser;
        if (role !== roles.GOOGLE_USER) {
          await transaction.rollback();
          return res.error('Unauthorized user', undefined, undefined, 403);
        }
        const errorValidation = questionnaireValidations.validate(
          req?.body ?? {},
        );
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          await transaction.rollback();
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'MR-WH-02',
            400,
          );
        }

        const {
          otp,
          applicationID,
          dataObject,
        }: {
          otp: string;
          applicationID: number;
          dataObject: Array<Record<string, any>>;
        } = errorValidation?.value ?? {};

        const response = await applicationService.createScreeningQuestionnaire(
          applicationID,
          otp,
          dataObject,
          transaction,
        );
        await transaction.commit();
        return res.success('Record created successfully', response, 200);
      } catch (error) {
        transaction.rollback();
        next(error);
      }
    },
  );
  return router;
}

export default masterRoutes;
