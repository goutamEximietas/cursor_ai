import { Router, Request, Response, NextFunction } from 'express';
import CandidateService from '../services/Candidate.service';
import { Candidates } from '../database/models/Candidates.models';
import { candidateSchema } from '../validations/candidate.validations';

function candidate() {
  const router = Router();
  const candidateService = new CandidateService();

  router.post('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, phone, currentCTC, expectedCTC, noticePeriod } =
        req.body;
      const errorValidation = candidateSchema.validate(req.body);
      if (errorValidation.error) {
        // throw new Error('Error while validating!')
        return res.error(
          'Invalid Input or missing required fields',
          null,
          'INPUT_ERROR',
          400,
        );
      }
      const data: Candidates = {
        name: name,
        email: email,
        phone: phone,
        currentCTC: currentCTC,
        expectedCTC: expectedCTC,
        noticePeriod: noticePeriod,
        resumeFileKey: 'string',
        isValid: true,
        createdAt: 'string',
        updatedAt: 'string',
        createdBy: 'string',
      };
      const response: Candidates = candidateService.createCandidate(data);
      if (!response) {
        throw new Error('Error while creating Candidate profile!');
      }
      
      return res.success('Candidate added successfully!', response,201);
    } catch (error: any) {
      next(error);
    }
  });

  return router;
}

//get api for candidates
export default candidate;
