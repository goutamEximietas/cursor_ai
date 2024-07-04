import { NextFunction, Request, Response, Router } from 'express';
import { createPresignedUrlForSupport } from '../utils/aws.utils';
import SupportService from '../services/Support.service';
import { supportSchema } from '../validations/support.validations';

function supportRoutes() {
  const router = Router();
  const service: SupportService = new SupportService();

  router.get(
    '/createPresignedURL',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const getPresignedResponse = await createPresignedUrlForSupport(900); //900 seconds
        res.success(
          'Successfully created presigned url',
          getPresignedResponse.data,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );

  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { role, email } = (req as any)?.user ?? {
        role: '',
        email: '',
      };

      const { error, value } = supportSchema.validate(req?.body);
      if (error) {
        const errorData = error.details.map((detail) => detail.message);
        return res.error(
          'The request body is invalid or missing required fields',
          errorData,
          'SU_PO_1',
          400,
        );
      }

      const { supportFileKey, message } = value ?? {
        supportFileKey: [],
        message: '',
      };
      const responseFromDb = await service.create(
        { supportFileKey, message },
        email,
      );

      return res.success('Support was created', responseFromDb);
    } catch (error) {
      next(error);
    }
  });
  return router;
}

export default supportRoutes;
