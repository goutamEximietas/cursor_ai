import { NextFunction, Request, Response, Router } from 'express';
import InterviewService from '../services/Interview.service';
import auth from './middleware/auth.middleware';
import { feedbackSchema } from '../validations/feedback.validation';
import { FeedbackAttributes } from '../database/models/Feedback.models';
import { roles } from '../utils/constants.utils';

function feedback() {
  const router = Router();
  const service = new InterviewService();

  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const createdBy = (req as any)?.user?.email ?? "";
      const { interviewID,applicationID, roundName, questions, answers, overallRemarks, skillScore, status } = req.body;
      const errorValidation = feedbackSchema?.validate(req.body);
      if (errorValidation?.error) {
        return res.error('Invalid Input or missing required fields', null, 'INPUT_ERROR', 400);
      }
      const feedbackData: FeedbackAttributes = {
        interviewID,
        applicationID,
        roundName,
        questionAsked: questions,
        answers,
        overallRemarks,
        skillScores: skillScore,
        feedbackStatus: status,
        createdBy: createdBy
      };
      const savedFeedback = await service.createFeedback(feedbackData);
      if (!savedFeedback) {
        return res.error('Error while creating Feedback', null, 'INTERNAL_SERVER_ERROR', 500);
      }
      return res.success('Feedback created successfully', savedFeedback.interviewID, 201);
    } catch (error) {
      next(error);
    }
  })
    .get('/:applicationID', auth, async (req: Request, res: Response, next: NextFunction) => {

      try {
        const role = (req as any)?.user?.role;
        if (role !== roles.HR_RECRUITER) {
          throw { statusCode: 401, message: 'Unautherized Access' };
        }
        const applicationID: string = req?.params?.applicationID ?? "";
        const feedback = service.getFeedbackForApplication(applicationID);
        if (!feedback) {
          throw { statusCode: 404, message: 'Application ID not found' };
        }
        return res.success('Feedback fetched successfully', feedback, 201);
      } catch (error) {
        next(error);
      }
    })
  return router;
}

export default feedback;