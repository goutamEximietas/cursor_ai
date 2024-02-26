import { Router, Request, Response, NextFunction } from 'express';
import CandidateService from '../services/Candidate.service';
import { Candidates } from '../database/models/Candidates.models';
import { candidateSchema } from '../validations/candidate.validations';
import auth from './middleware/auth.middleware';

function candidate() {
  const router = Router();
  const candidateService = new CandidateService();

  router.post('/', auth, async(req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, currentCTC, expectedCTC, noticePeriod } = req.body;
    const errorValidation = candidateSchema?.validate(req.body);
    if (errorValidation?.error) {
      return res.error('Invalid Input or missing required fields', null, 'INPUT_ERROR', 400);
    }
    const data: Candidates = {
      name: name,
      email: email,
      phone: phone,
      currentCTC: currentCTC,
      expectedCTC: expectedCTC,
      noticePeriod: noticePeriod,
      resumeFileKey: 'string',
    };
    const response = await candidateService.createCandidate(data);
    if (!response) {
      return res.error('Error while creating Candidate profile', null, 'INTERNAL_SERVER_ERROR', 500);
    }

    return res.success('Candidate added successfully!', response, 201);
  } catch (error: any) {
    next(error);
  }
});

  //get api for individual candidates
  router.get('/:candidateID', auth, async(req: Request, res: Response, next: NextFunction) => {
    try {
      const candidateID: string = req?.params?.candidateID ?? "";
      const getCandidateDetails = await candidateService.getCandidateDetails(candidateID);
      return res.success('Candidate details fetched succesfully', getCandidateDetails, 200);
    } catch (error: any) {
      next(error);
    }
  });

  //put api for individual candidates
  router.put('/:candidateID', auth, async(req: Request, res: Response, next: NextFunction) => {
    try {
      const candidateID: string = req?.params?.candidateID ?? "";
      const { name, email, phone, currentCTC, expectedCTC, noticePeriod } =
        req.body;
      const errorValidation = candidateSchema?.validate(req.body);
      if (errorValidation?.error) {
        return res.error('Invalid Input or missing required fields', null, 'INPUT_ERROR', 400);
      }
      const data = { name, email, phone, currentCTC, expectedCTC, noticePeriod };
      const updatedCandidateDetails = await candidateService.updateCandidate(candidateID, data);
      return res.success('Candidate details updated succesfully', updatedCandidateDetails, 200);
    } catch (error: any) {
      next(error);
    }
  });

  //Delete api for
 

  return router;
}


export default candidate;
