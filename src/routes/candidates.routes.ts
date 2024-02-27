import { Router,Request, Response, NextFunction } from 'express';
import CandidateService from '../services/Candidate.service';
// import { Candidates } from '../database/models/Candidates.models';
import auth from './middleware/auth.middleware';

function candidates() {
    const router = Router();  
    const candidateService = new CandidateService();
  
    router.get('/',auth, async (req:Request,res:Response,next:NextFunction)=>{ 
        //Retrieves a list of all candidates with paginations
        const { page = 1 , pageSize = 10 }: { page?: number; pageSize?: number } = req?.query??{page:1,pageSize:10};
        try {
            const getCandidates= await candidateService.getCandidates(Number(page), Number(pageSize));
            // console.log(getCandidates)
            return res.success('Candidates fetched succesfully', getCandidates,200);
            // return res.success("messgae",getCandidates,undefined)
          } catch (error: any) {
            next(error);
          }
    });
    return router;
  }
  
  export default candidates;