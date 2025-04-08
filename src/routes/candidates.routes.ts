import { NextFunction, Request, Response, Router } from 'express';
import { Op } from 'sequelize';
import CandidateService from '../services/Candidate.service';
import UserService from '../services/User.service';
import { applicationStatus, roles } from '../utils/constants.utils';
import auth from './middleware/auth.middleware';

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
          currentApplicationStatus,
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
          currentApplicationStatus?: string;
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
          currentApplicationStatus: null,
          order: null,
          orderKey: null,
          businessUnit: null,
          vertical: null,
          tags: null,
        };
        const { f = null }: { f?: string[] | null } = req.query;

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
        if (currentApplicationStatus) {
          if (currentApplicationStatus === applicationStatus.TECHNICAL_HOLD)
            filter.isTechnicalHold = true;
          else
            filter.currentApplicationStatus = {
              [Op.iLike]: `${currentApplicationStatus}%`,
            };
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

  return router;
}

export default candidates;
