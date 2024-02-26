import { Router,Request, Response, NextFunction } from 'express';
import { IRequisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';
import { User } from 'database/models/User.models';


function requisitions() {
    const router = Router();  
    const service = new RequisitionService();
    router.get('/', async(req:Request,res:Response,next:NextFunction)=>{ // Can be accessed by the hiring manager who has created it and by the hr-recruiter who is assigned to it
        const { page = 1 , pageSize = 10 }: { page?: number; pageSize?: number } = req?.query??{page:1,pageSize:10};
        const user:User|undefined=req?.user??"";
        const role:string=user?.role??"";
        const email:string=user?.email??"";
        // const role:string = "HR_RECRUITER"??""; //we will get the role from the user auth token
        // const email: string = "john@example.com"??""; //email from auth token
        try{
            const data:IRequisition[] | undefined = await service.getRequisitionsByRole(role,email, page, pageSize)
            if (data?.length===0 || data===undefined)
                return res.error("No requisitions found",undefined,'REQUISITION-GETBYROLE',404);
            return res.success("Requisitions fetched succesfully",data)
        }catch(err){
            next(err)
        }
    });
    return router;
  }
  
  export default requisitions;
  