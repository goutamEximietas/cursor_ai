import { NextFunction, Request, Response, Router } from 'express';
import { Requisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';

function requisition() {
  const router = Router();
  const service = new RequisitionService();

  router.get('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: Requisition = {
        id: '3w243243242342',
        name: 'Requisition Data',
      };
      const response: Requisition = service.createRequisition(data);
      if (!response) {
        throw new Error('Error while creating user!');
      }
      res.locals.status = true;
      res.locals.message = 'Successfully created requisition';
      res.locals.data = response;
      next();
    } catch (err: any) {
      res.locals.status = false;
      res.locals.message = err.message ?? 'Something went wrong!';
      res.locals.data = {};
      res.locals.errorCode = 'SMN-321-23';
      next();
    }
  });

  return router;
}

export default requisition;
