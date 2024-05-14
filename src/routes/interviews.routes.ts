import { NextFunction, Request, Response, Router } from 'express';
import InterviewService from '../services/Interview.service';
import auth from './middleware/auth.middleware';

function interviews() {
    const router = Router();
    const service = new InterviewService();

    router.get('/',auth,async (req: Request, res: Response, next: NextFunction)=>{
        try {
          const email = (req as any)?.user?.email;
          const {
            page = 0,
            pageSize = 10,
          }: { page?: number; pageSize?: number } = req?.query ?? {
            page: 1,
            pageSize: 10,
          };
          //  service.validatePaginationParameters(page, pageSize);
          const panelistInterviews = await service.getInterviewsForPanelist(
            email,
            Number(page),
            Number(pageSize),
          );
          return res.success(
            'All interviews fetched successfully for the panelist',
            panelistInterviews,
            200,
          );
        } catch (error) {
             next(error);
       }
     })
     return router;
}


export default interviews;