import { Router,Request, Response, NextFunction } from 'express';
import { Requisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';

function requisitions() {
    const router = Router();  
    const service = new RequisitionService();
  
    router.get('/', (req:Request,res:Response,next:NextFunction)=>{ //to get the requisitions for an HR-recruiter and hiring manager according to their role and requisitions assigned.
        const { page = 1 , pageSize = 10 }: { page?: number; pageSize?: number } = req?.query??{page:1,pageSize:10};
        const role:string = "HR_RECRUITER"??""; //we will get the role from the user auth token
        const email: string = "john@example.com"??""; //email from auth token
        try{
            const data:Requisition[] | undefined = service.getRequisitionsByRole(role,email, page, pageSize)
            if (data?.length===0 || data===undefined)
                return res.error("No requisitions found",null,'REQUISITION-GETBYROLE',404);
            return res.success("Requisitions fetched succesfully",data)
        }catch(err){
            next(err)
        }
    });
    return router;
  }
  
  export default requisitions;
  