import { Router, Request, Response, NextFunction } from 'express';
import CandidateService from '../services/Candidate.service';
// import { Candidates } from '../database/models/Candidates.models';
import auth from './middleware/auth.middleware';
import { Op } from 'sequelize';
import { applicationStatus, roles } from '../utils/constants.utils';

function candidates() {
  const router = Router();
  const candidateService = new CandidateService();

  router.get(
    '/',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const email: string = user?.email ?? '';
        if (role === roles.PANELIST) {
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
        };
        // console.log({order,orderKey,searchQuery})
        const { f = null }: { f?: string[] | null } = req.query;

        const filter: Record<string, any> = {};

        if (candidateID) {
          filter.candidateID = candidateID;
        }

        if (noticePeriod) {
          // filter.noticePeriod = typeof noticePeriod === 'string' ? Number(noticePeriod) : noticePeriod;
          filter.noticePeriod = { [Op.gte]: noticePeriod };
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
        if (preferredLocation) {
          filter.preferredLocation = preferredLocation;
        }
        if (skills) {
          // filter.skills=skills;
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
          filter.owner = { [Op.iLike]: `%${owner}%` };
        }
        if (currentApplicationStatus) {
          // filter.currentApplicationStatus =
          //   currentApplicationStatus === applicationStatus?.CANCELLED
          //     ? applicationStatus?.CANCELLED
          //     : { [Op.iLike]: `${currentApplicationStatus}%` };
          filter.currentApplicationStatus = {
            [Op.iLike]: `${currentApplicationStatus}%`,
          };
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
