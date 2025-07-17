import { NextFunction, Request, Response, Router } from 'express';
import { Op } from 'sequelize';
import CandidateService from '../services/Candidate.service';
import UserService from '../services/User.service';
import { applicationStatus, roles } from '../utils/constants.utils';
import auth from './middleware/auth.middleware';
import secretAuth from './middleware/secret.middleware';
import { ICandidates } from 'database/models/Candidates.models';

function candidates() {
  const router = Router();
  const candidateService = new CandidateService();
  const userService = new UserService();

  router.get(
    '/',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const email: string = user?.email ?? '';
        if ([roles.PANELIST, roles.HR_OPS].includes(role)) {
          return res.error('Forbidden', null, 'CA-GA-1', 403);
        }
        const {
          page,
          pageSize,
          candidateID,
          noticePeriod,
          minExperience,
          maxExperience,
          currentLocation,
          preferredLocation,
          skills,
          searchQuery,
          // currentApplicationStatus,
          name,
          owner,
          order = 'DESC',
          orderKey = 'candidateID',
          businessUnit,
          vertical,
          tags,
        }: {
          page?: number;
          pageSize?: number;
          candidateID?: string | number;
          noticePeriod?: string | number;
          minExperience?: string | number;
          maxExperience?: string | number;
          currentLocation?: string;
          preferredLocation?: string;
          skills?: [];
          searchQuery?: string;
          // currentApplicationStatus?: string[];
          name?: string;
          owner?: string;
          order?: string;
          orderKey?: string;
          businessUnit?: string;
          vertical?: string;
          tags?: string[];
        } = req?.query ?? {
          page: null,
          pageSize: null,
          candidateID: null,
          noticePeriod: null,
          minExperience: null,
          maxExperience: null,
          currentLocation: '',
          preferredLocation: '',
          skills: [],
          searchQuery: '',
          name: null,
          owner: null,
          // currentApplicationStatus: [],
          order: null,
          orderKey: null,
          businessUnit: null,
          vertical: null,
          tags: null,
        };
        const { f = null }: { f?: string[] | null } = req.query;
        let {
          currentApplicationStatus = '',
        }: { currentApplicationStatus?: string } = req?.query ?? {};

        const filter: Record<string, any> = {};

        if (candidateID) {
          filter.candidateID = candidateID;
        }

        if (noticePeriod) {
          filter.noticePeriod = { [Op.lte]: noticePeriod };
        }

        if (maxExperience && minExperience) {
          filter.experience = {
            [Op.and]: [
              { [Op.lte]: maxExperience },
              { [Op.gte]: minExperience },
            ],
          };
        } else if (maxExperience) {
          filter.experience = { [Op.lte]: maxExperience };
        } else if (minExperience) {
          filter.experience = { [Op.gte]: minExperience };
        }

        if (currentLocation) {
          filter.currentLocation = currentLocation;
        }
        if (businessUnit) {
          filter.businessUnit = businessUnit;
        }
        if (vertical) {
          filter.vertical = vertical;
        }
        if (preferredLocation) {
          filter.preferredLocation = preferredLocation;
        }
        if (skills) {
          const skillsArray = (skills as unknown as string)
            .replace(/\[|\]|'/g, '')
            .split(',')
            .map((skill) => skill.trim());

          filter.skills = { [Op.contains]: skillsArray };
        }
        if (name) {
          filter.name = { [Op.iLike]: `%${name}%` };
        }

        if (owner) {
          if (role !== roles.HR_RECRUITER) {
            filter.owner = { [Op.iLike]: `%${owner}%` };
          } else {
            const allReportees: string[] =
              await userService.getAllReportees(email);
            if (allReportees.includes(owner))
              filter.owner = { [Op.iLike]: `%${owner}%` };
            else filter.owner = email;
          }
        }

        let statusFilter: string[] = [];
        if (currentApplicationStatus) {
          statusFilter = currentApplicationStatus.split(',');
        }

        if (statusFilter && statusFilter.length > 0) {
          if (statusFilter.includes(applicationStatus.TECHNICAL_HOLD)) {
            statusFilter.splice(
              statusFilter.indexOf(applicationStatus.TECHNICAL_HOLD),
              1,
            ); //to delete the technical hold status from the array
            // Use Op.or to handle both technical hold and application status
            filter[Op.or as unknown as keyof typeof Op] = [
              { currentApplicationStatus: { [Op.in]: statusFilter } },
              { isTechnicalHold: true },
            ];
          } else {
            filter[Op.and as unknown as keyof typeof Op] = [
              { currentApplicationStatus: { [Op.in]: statusFilter } },
              { isTechnicalHold: false },
            ];
            // filter.currentApplicationStatus = { [Op.in]: statusFilter };
          }
        }

        if (tags) {
          const tagsArray = (tags as unknown as string)
            .replace(/\[|\]|'/g, '')
            .split(',')
            .map((tag) => tag.trim());

          filter.tags = { [Op.contains]: tagsArray };
        }
        const data = await candidateService.getAllCandidates(
          page!,
          pageSize!,
          filter,
          searchQuery!,
          f as any,
          order!,
          orderKey!,
          role,
          email,
        );

        return res.success('Candidates fetched successfully', data);
      } catch (error: any) {
        next(error);
      }
    },
  );
  //this api will be used for resume search feature
  router.get(
    '/resumeSearch',
    secretAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const updatedAt: string | null =
          (req?.query?.updated_since as string) ?? null;
        let candidates: ICandidates[] = [];
        //get all the candidates who are active excluding the sensitive information.
        if (updatedAt) {
          //get the candidates who are created or updated after the given date
          candidates =
            await candidateService.getAllCandidatesForResumeSearchWithUpdatedDate(
              new Date(updatedAt as any as Date),
            );
        } else {
          candidates = await candidateService.getAllCandidatesForResumeSearch();
        }
        if (!candidates || candidates.length === 0) {
          return res.error('No candidates found', null, 'CA-RS-1', 500);
        }
        return res.success('Candidates fetched successfully', candidates);
      } catch (error: any) {
        next(error);
      }
    },
  );

  return router;
}

export default candidates;
