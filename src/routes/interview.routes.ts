import { NextFunction, Request, Response, Router } from 'express';
import { InterviewAttributes } from '../database/models/Interview.models'
import InterviewService from '../services/Interview.service';
import { interviewSchema } from '../validations/interview.validation';
import auth from './middleware/auth.middleware';

function interview() {
    const router = Router();
    const service = new InterviewService();

    router.post('/',auth, async(req: Request, res: Response, next: NextFunction) => {
      try {
        const role = (req as any)?.user?.role;
        const createdBy=(req as any)?.user?.email??"";
        const updatedBy=(req as any)?.user?.email??"";
        console.log(role);
        if (role !== 'HR-Recruiter'){
          throw { statusCode: 401, message: 'Unautherized Access' };
        } 
        const {requisitionID,applicationID,roundNumber,roundName,interviewTimeStamp,interviewLink,pannelist } = req.body;
            const errorValidation = interviewSchema?.validate(req.body);
            if (errorValidation?.error) {
              return res.error('Invalid Input or missing required fields', null, 'INPUT_ERROR', 400);
            }
            const newInterview: InterviewAttributes = {
              requisitionID,
              applicationID,
              roundNumber,
              roundName,
              interviewTime: interviewTimeStamp, 
              interviewLink,
              interviewer: pannelist, 
              createdBy: createdBy, 
              updatedBy: updatedBy,
            };

            const response = await service.createInterview(newInterview);
            if (!response) {
                throw new Error('Error while creating interview!');
            }

           res.success('Interview created successfully and email has been send to panalist', response, 201);
      
          } catch (error) {
            next(error);
        }  
    })
    .get('/:panalistEmail',auth,async (req: Request, res: Response, next: NextFunction)=>{
       try {
        const role = (req as any)?.user?.role;
        console.log(role);
        if (role !== 'HR-Recruiter'){
          throw { statusCode: 401, message: 'Unautherized Access' };
        }

            const panelistEmail:string = req?.params?.panalistEmail??"";
            const panelistInterviews = service.getInterviewsForPanelist(panelistEmail);
            const panelistInterviewsResponse=await panelistInterviews;
            if (panelistInterviewsResponse?.length === 0) {
              throw { statusCode: 404, message: 'No interviews found for the panelist' };
            }

            res.success('All interviews fetched successfully for the panelist', panelistInterviews, 201);
          } catch (error) {
            next();
          }
    })
    return router;
}

export default interview;