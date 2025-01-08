import { NextFunction, Request, Response, Router } from 'express';
import InterviewService from '../services/Interview.service';
import auth from './middleware/auth.middleware';
import { feedbackSchema } from '../validations/feedback.validation';
import { roles } from '../utils/constants.utils';
import { FeedbackAttributes } from '../database/models/Feedback.models';

function feedback() {
  const router = Router();
  const service = new InterviewService();

  router.patch(
    '/',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const {
          interviewID,
          applicationID,
          roundName,
          roundNumber,
          feedback,
          overallRemarks,
          feedbackStatus,
          feedbackID,
        } = req.body;
        const user: any = req?.user ?? {};
        const role = user?.role ?? '';
        const updatedBy = user?.email ?? '';
        const errorValidation = feedbackSchema?.validate(req.body, {
          allowUnknown: true,
        });
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'FB-FIELDS-1',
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
          feedbackID,
          updatedBy,
          submittedBy: updatedBy,
        };
        const savedFeedback = await service.updateFeedback(
          {
            ...feedbackData,
            updatedBy,
          },
          role,
        );
        if (!savedFeedback) {
          return res.error(
            'Error while creating Feedback',
            null,
            'FB-UR-1',
            500,
          );
        }
        return res.success('Feedback updated successfully', savedFeedback, 200);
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
