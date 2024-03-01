import { Router, Request, Response, NextFunction } from 'express';
import CandidateService from '../services/Candidate.service';
import { ICandidates } from '../database/models/Candidates.models';
import { candidateSchema } from '../validations/candidate.validations';
import auth from './middleware/auth.middleware';
import { createPresignedURL, getS3DocumentURL } from '../utils/aws.utils';

function candidate() {
  const router = Router();
  const candidateService = new CandidateService();

  router.post('/', auth, async(req: Request, res: Response, next: NextFunction) => {
  try {
    const createdBy=(req as any)?.user?.email??"";
    const updatedBy=createdBy;
    const { name, email, phone,location,skills, currentCTC, expectedCTC, noticePeriod,experience,resumeFileKey } = req.body;
    const errorValidation = candidateSchema?.validate(req.body);
    if (errorValidation?.error) {
      return res.error('Invalid Input or missing required fields', null, 'INPUT_ERROR', 400);
    }
    const data: ICandidates = {
      name: name,
      email: email,
      phone: phone,
      location: location,
      skills: skills,
      currentCTC: currentCTC,
      expectedCTC: expectedCTC,
      noticePeriod: noticePeriod,
      experience: experience,
      resumeFileKey: resumeFileKey,
      createdBy: createdBy,
      updatedBy: updatedBy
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

//Creating presigned url
router.get(
  '/createPresignedURL',auth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const getPresignedResponse = await createPresignedURL();
      res.success(
        'Succcessfuuly crated presigned url',
        getPresignedResponse.data,
        200,
      );
    } catch (error) {
      next(error);
    }
  },
);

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
      const updatedBy=(req as any)?.user?.email??""
      const candidateID: string = req?.params?.candidateID ?? "";
      const { name, email, phone,location,skills, currentCTC, expectedCTC, noticePeriod,experience,resumeFileKey } =
        req.body;
      const errorValidation = candidateSchema?.validate(req.body);
      if (errorValidation?.error) {
        return res.error('Invalid Input or missing required fields', null, 'INPUT_ERROR', 400);
      }
      const data = { name, email, phone,location,skills, currentCTC, expectedCTC, noticePeriod,experience,resumeFileKey,updatedBy };
      const updatedCandidateDetails = await candidateService.updateCandidate(candidateID, data);
      return res.success('Candidate details updated succesfully', updatedCandidateDetails, 200);
    } catch (error: any) {
      next(error);
    }
  });

   //This is for getting the downloadable link
   router.get(
    '/:candidateID/resume',auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        // console.log({ key: req?.body?.key ?? '' });
        const candidateID: string = req?.params?.candidateID ?? "";
        const getCandidateDetails = await candidateService.getCandidateDetails(candidateID);
        let key = req.body.key;
        if ('resumeFileKey' in getCandidateDetails) {
          key=getCandidateDetails.resumeFileKey;
        }
        const getPresignedResponse = await getS3DocumentURL({ Key: key });
        res.success(
          'Succcessfuuly crated presigned url',
          getPresignedResponse.data,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );

  //Delete api for candidate
  router.delete('/:candidateID', auth,async (req: Request, res: Response, next: NextFunction) => {
    try {
      const candidateID: string = req?.params?.candidateID ?? "";
      const updatedBy=(req as any)?.user?.email??""
      const result = await candidateService.deleteCandidate(candidateID,updatedBy);
  
      return res.success(result as any,{"candidateID":candidateID},200);
    } catch (error: any) {
      next(error);
    }
  });
  return router;
}


export default candidate;
