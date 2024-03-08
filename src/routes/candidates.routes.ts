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
        page = 1,
        pageSize = 10,
        candidateID,
        experience,
        location,
      }: { page?: number; pageSize?: number; candidateID?: string|number; experience?: string|number; location?: string } = req?.query??{page:1,pageSize:10,candidateID:null,experience:null,location:""};

      const filter: Record<string, any> = {};
      
      if (candidateID) {
        filter.candidateID = typeof candidateID === 'string' ? Number(candidateID) : candidateID;
      }

      if (experience) {
        filter.experience = typeof experience === 'string' ? Number(experience) : experience;
      }

      if (location) {
        filter.location = location;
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