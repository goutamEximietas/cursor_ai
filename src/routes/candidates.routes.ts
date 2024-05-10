import { Router,Request, Response, NextFunction } from 'express';
import CandidateService from '../services/Candidate.service';
// import { Candidates } from '../database/models/Candidates.models';
import auth from './middleware/auth.middleware';

function candidates() {
  const router = Router();
  const candidateService = new CandidateService();

  router.get('/', auth, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        page = 0,
        pageSize = 10,
        candidateID,
        noticePeriod,
        minExperience,
        maxExperience,
        currentLocation,
        permanentLocation,
        skills,
      }: { page?: number; pageSize?: number; candidateID?: string|number; noticePeriod?: string|number; minExperience?: string|number;maxExperience?: string|number;currentLocation?:string; permanentLocation?: string,skills?:[] } = req?.query??{page:1,pageSize:10,candidateID:null,noticePeriod:null,minExperience:null,maxExperience:null,currentLocation:"",permanentLocation:"",skills:[]};

      const filter: Record<string, any> = {};
      
      if (candidateID) {
        filter.candidateID = typeof candidateID === 'string' ? Number(candidateID) : candidateID;
      }
           
      if (noticePeriod) {
        filter.noticePeriod = typeof noticePeriod === 'string' ? Number(noticePeriod) : noticePeriod;
      }

      if (maxExperience) {
        filter.maxExperience = typeof maxExperience === 'string' ? Number(maxExperience) : maxExperience;
      }
      if (minExperience) {
        filter.minExperience = typeof minExperience === 'string' ? Number(minExperience) : minExperience;
      }
      if (currentLocation) {
        filter.currentLocation = currentLocation;
      }
      if (permanentLocation) {
        filter.permanentLocation = permanentLocation;
      }
      if(skills){
        filter.skills=skills;
      }
      const getCandidates = await candidateService.getCandidates(Number(page), Number(pageSize), filter);

      return res.json({ success: true,message: 'Candidates fetched successfully', data: getCandidates  });
    } catch (error: any) {
      next(error);
    }
  });

  return router;
}
  
  export default candidates;