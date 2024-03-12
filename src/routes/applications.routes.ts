import { Router,Request, Response, NextFunction } from 'express';
import ApplicationService from '../services/Application.service';
import { roles } from '../utils/constants.utils';
import RequisitionService from '../services/Requisition.service';

function applications() {
    const router = Router();  
    const applicationService = new ApplicationService();
    const requisitionService = new RequisitionService();
    router.get('/',async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const {role,email} = (req as any)?.user??{role:"",email:""};
            if(!role || !email){
                return res.error("role and email is not valid", null, 'AP-RO-34', 500);
            }
            const { status="",requisitionID, page = 1 , pageSize = 10 }: { status?: string;requisitionID?:string;page?: number; pageSize?: number } = req?.query??{status:"",requisitionID:"",page:1,pageSize:10};
            if(!requisitionID){
                return res.error("Missing requisition id", null, 'Bad Request', 400);
            }else if(!status && requisitionID){
                if(role === roles?.HR_RECRUITER){
                    const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
                    if(!requisitionDetails){
                        return res.error("Unable to fetch the requisition details", null, 'AP-RO-35', 500);
                    }
                    if(!requisitionDetails?.hrRecruiter){
                        return res.error("Hr recruiter is not assigned yet", null, 'AP-RO-36', 500);
                    }
                    if(email === requisitionDetails?.hrRecruiter){
                        const applications = await applicationService.readApplicationByRequisitionId(requisitionID,page,pageSize);
                        if(!applications){
                            return res.error("Unable to find applications", null, 'AP-RO-37', 500);
                        }
                        return res.success("Applications fetched successfully",applications,200);
                    }
                }else if(role === roles?.HIRING_MANAGER ){
                    const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
                    if(!requisitionDetails){
                        return res.error("Unable to fetch the requisition details", null, 'AP-RO-35', 500);
                    }
                    if(email===requisitionDetails?.createdBy){
                        const applications = await applicationService.readApplicationByRequisitionId(requisitionID,page,pageSize);
                        if(!applications){
                            return res.error("Unable to find applications", null, 'AP-RO-37', 500);
                        }
                        return res.success("Applications fetched successfully",applications,200);
                    }
                }else{
                    return res.error("unauthorized to access this route",null,'AP-RO-38',401);
                }
            }else if(requisitionID && status){
                const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
                if(!requisitionDetails){
                    return res.error("Unable to fetch the requisition", null, 'AP-RO-39', 500);
                }
                if(role === roles?.HR_RECRUITER && email === requisitionDetails?.hrRecruiter){
                    const applications = await applicationService.readApplicationByStatus(status,requisitionID,page,pageSize);
                    if(!applications){
                        return res.error("Unable to read applications", null, 'AP-RO-40', 500);
                    }
                    return res.success("Applications fetched successfully",applications,200);
                }else{
                    return res.error("status is invalid or unauthorized to access this route", null, 'AP-RO-41', 500);
                }
            }else{
                return res.error("Unauthorized to access this route", null, 'AP-RO-42', 401);
            }
        } catch (error) {
            next(error);
        }
    })
    return router;
  }
  
  export default applications;