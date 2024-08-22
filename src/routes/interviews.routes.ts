import { NextFunction, Request, Response, Router } from 'express';
import InterviewService from '../services/Interview.service';
import auth from './middleware/auth.middleware';

function interviews() {
  const router = Router();
  const service = new InterviewService();

  router.get(
    '/',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const email = (req as any)?.user?.email;
        const role = (req as any)?.user?.role;
        const {
          page = 0,
          pageSize = 10,
          isVirtualInterview,
          feedbackStatus,
          searchQuery,
        }: {
          page?: number;
          pageSize?: number;
          isVirtualInterview?: boolean;
          feedbackStatus?: string;
          searchQuery?: string;
        } = req?.query ?? {
          page: 1,
          pageSize: 10,
          isVirtualInterview: true,
          feedbackStatus: '',
          searchQuery: '',
        };

        const filter: Record<string, any> = {};

        if (isVirtualInterview) {
          filter.isVirtualInterview = isVirtualInterview;
        }
        if (feedbackStatus) {
          filter.feedbackStatus = feedbackStatus;
        }
        //  service.validatePaginationParameters(page, pageSize);
        const panelistInterviews = await service.getInterviewsForPanelist(
          email,
          role,
          Number(page),
          Number(pageSize),
          filter,
          searchQuery!,
        );
        return res.success(
          'All interviews fetched successfully for the panelist',
          panelistInterviews,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default interviews;
