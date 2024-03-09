import { NextFunction, Request, Response, Router } from 'express';
import InterviewService from '../services/Interview.service';
import auth from './middleware/auth.middleware';
import { feedbackSchema } from '../validations/feedback.validation';
import { FeedbackAttributes } from '../database/models/Feedback.models';
import { roles } from '../utils/constants.utils';

function feedback() {
  const router = Router();
  const service = new InterviewService();

  router.post(
    '/',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const createdBy = (req as any)?.user?.email ?? '';
        const {
          interviewID,
          applicationID,
          roundName,
          roundNumber,
          feedback,
          overallRemarks,
          feedbackStatus,
        } = req.body;
        const errorValidation = feedbackSchema?.validate(req.body, {
          allowUnknown: true,
        });
        if (errorValidation?.error) {
          return res.error(
            'Invalid Input or missing required fields',
            errorValidation?.error,
            'MISSING-FIELDS-1',
            400,
          );
        }
        const feedbackData: FeedbackAttributes = {
          interviewID,
          applicationID,
          roundName,
          roundNumber,
          feedback,
          overallRemarks,
          feedbackStatus,
          createdBy: createdBy,
        };
        const savedFeedback = await service.createFeedback(feedbackData);
        if (!savedFeedback) {
          return res.error(
            'Error while creating Feedback',
            null,
            'INTERNAL-SERVER-ERROR',
            500,
          );
        }
        return res.success('Feedback created successfully', savedFeedback, 200);
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/:applicationID',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const role = (req as any)?.user?.role;
        if (role !== roles.HR_RECRUITER && role !== roles.HIRING_MANAGER) {
          return res.error('Unauthorized Access', null, 'Unauthorized', 401);
        }
        const applicationID: string = req?.params?.applicationID ?? '';
        const feedback = await service.getFeedbackForApplication(applicationID);

        return res.success('Feedback fetched successfully', feedback, 200);
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default feedback;