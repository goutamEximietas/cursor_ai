import { NextFunction, Request, Response, Router } from 'express';
import { Requisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';

function requisition() {
  const router = Router();
  const service = new RequisitionService();

  router.get('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.body.id) {
        res.error('Requisition created successfully!', null, 'VAL_ERR_1');
        return;
      }
      const data: Requisition = {
        id: '3w243243242342',
        name: 'Requisition Data',
      };
      const response: Requisition = service.createRequisition(data);
      if (!response) {
        throw new Error('Error while creating user!');
      }
      res.success('Requisition created successfully!', response, 200);
    } catch (err: any) {
      next(err);
    }
  });

  return router;
}

export default requisition;
