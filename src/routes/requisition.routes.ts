import { NextFunction, Request, Response, Router } from 'express';
import { Requisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';

function requisition() {
  const router = Router();  
  const service = new RequisitionService();

  router.get('/:requisitionID', (req: Request, res: Response, next: NextFunction) => {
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
