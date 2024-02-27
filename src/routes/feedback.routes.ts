import { NextFunction, Request, Response, Router } from 'express';
import InterviewService from '../services/Interview.service';
import auth from './middleware/auth.middleware';
import { feedbackSchema } from '../validations/feedback.validation';
import { FeedbackAttributes } from 'database/models/Feedback.models';

function feedback(){
    const router = Router();
    const service = new InterviewService();
    
    router.post('/',async(req: Request, res: Response, next: NextFunction)=>{
    try{
      const createdBy = (req as any)?.user?.email??"";
      const {interviewID,roundName,questions,answers,overallRemarks,skillScore,status} = req.body;
      const errorValidation = feedbackSchema?.validate(req.body);
      if (errorValidation?.error) {
        return res.error('Invalid Input or missing required fields', null, 'INPUT_ERROR', 400);
      }
      const feedbackData: FeedbackAttributes = {
            interviewID,
            roundName,
            questionAsked: questions,
            answers,
            overallRemarks,
            skillScores:skillScore,
            feedbackStatus:status,
            createdBy: createdBy
          };
  
          const savedFeedback = await service.createFeedback(feedbackData);
  
          if (!savedFeedback) {
            throw new Error('Error while saving feedback!');
          }
  
          res.success('Feedback created successfully', savedFeedback, 201);
  
        } catch (error) {
          next(error);
        }
    })
    .get('/:applicationID',auth,async (req: Request, res: Response, next: NextFunction)=>{
      
        try {
          const role = (req as any)?.user?.role;
      if (role !== 'HR-Recruiter'){
        throw { statusCode: 401, message: 'Unautherized Access' };
        }
      
            const applicationID :string = req?.params?.applicationID??"";
      
            const feedback = service.getFeedbackForApplication(applicationID);
      
            if (!feedback) {
              throw { statusCode: 404, message: 'Application ID not found' };
              
            }
      
            res.success('Feedback fetched successfully', feedback, 201);
          } catch (error) {
            next(error);
          }
    })
    return router;
}

export default feedback;