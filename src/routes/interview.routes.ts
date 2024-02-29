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
        if (role !== 'HR-RECRUITER'){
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
              return res.error('Error while creating Interview', null, 'INTERNAL_SERVER_ERROR', 500);
            }
           return res.success('Interview created successfully and email has been send to panalist', response, 201);
          } catch (error) {
            next(error);
        }  
    })
    .get('/pannelist/:pannelistEmail',auth,async (req: Request, res: Response, next: NextFunction)=>{
       try {
        const role = (req as any)?.user?.role;
        console.log(role);
        if (role !== 'HR-RECRUITER'){
          throw { statusCode: 401, message: 'Unautherized Access' };
        }
        const pannelistEmail:string = req?.params?.pannelistEmail??"";
        const panelistInterviews =await service.getInterviewsForPanelist(pannelistEmail);
        return res.success('All interviews fetched successfully for the panelist', panelistInterviews, 201);
      } catch (error) {
            next(error);
      }
    })
    .get('/:interviewID',auth,async (req: Request, res: Response, next: NextFunction)=>{
      try{
        const role = (req as any)?.user?.role;
        console.log(role);
        if (role !== 'HR-RECRUITER'){
          throw { statusCode: 401, message: 'Unautherized Access' };
        }
        const interviewId:string = req?.params?.interviewID??"";
        const interviewDetails = await service.getInterviewDetails(interviewId);
        return res.success('Interview details fetched succesfully', interviewDetails, 200);
      }catch(error){
        next(error)
      }
    })
    return router;
}

export default interview;