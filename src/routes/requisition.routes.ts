import { NextFunction, Request, Response, Router } from 'express';
import { Requisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';
import auth from './middleware/auth.middleware';

function requisition() {
  const router = Router();  
  const service = new RequisitionService();

  router.get('/:requisitionID',auth, (req: Request, res: Response, next: NextFunction) => {
    try {
      const requisitionID:string = req?.params?.requisitionID??"";
      const response: Requisition | undefined = service.getRequisitionById(requisitionID)
      if (!response) {
        // throw new Error("No requisitions found")
        return res.error("No requisitions found",null,'REQUISITION-GETBYID',404);

      }
      
      return res.success("Job requisitions fetched succesfully",response)
    } catch (err: any) {
      next(err);
    }
  });
  return router;
}

export default requisition;
