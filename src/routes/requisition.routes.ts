import { NextFunction, Request, Response, Router } from 'express';
import { IRequisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';
import { statusSchema } from '../validations/requisition.validations';
import {requisitionSchema} from "../validations/requisitions.validations";
import { User } from '../database/models/User.models';
import { v4 as uuidv4 } from 'uuid';
import { roles } from '../utils/constants.utils';


function requisition() {
  const router = Router();  
  const service = new RequisitionService();

  router.get('/:requisitionID',async (req: Request, res: Response, next: NextFunction) => { //to get the details of each requisition by id.
    try {
      const requisitionID:string = req?.params?.requisitionID??"";
      const response: IRequisition | undefined = await service.getRequisitionById(requisitionID); //get the requisition details
      if (!response) {
        // throw new Error("No requisitions found")
        return res.error("Requisition not found",undefined,'REQUISITION-GETBYID',404);

      }
      
      return res.success("Job requisitions fetched succesfully",response)
    } catch (err: any) {
      next(err);
    }
  });

  

  router.patch('/:requisitionID',async (req: Request, res: Response, next: NextFunction) => {//to update the verification status of the requisition
    try {
      const user:User|undefined=req?.user??"";
      const role:string=user?.role??"";
      const requisitionID:string = req?.params?.requisitionID??"";
      const {error,value} = statusSchema.validate(req?.body);

      if (error){
        const  errorData=error.details.map((detail) => detail.message)
        return res.error("Please enter a correct verification status",errorData,"REQUISITION-PATCHJOI",400)
      }
      const status = value?.status??"";
      const response: IRequisition | undefined | string = await service.updateStatus(requisitionID,status,role);
      if (response === undefined) {
        // throw new Error("No requisitions found")
        return res.error("No requisitions found",undefined,'REQUISITION-PATCHSTATUS',404);
      }
      if (typeof response=== 'string'){
        return res.error(response,undefined,undefined,409)
      }
      
      return res.success("Requisition status updated succesfully",response)
    } catch (err: any) {
      next(err);
    }
  })
  router.post("/",async(req:Request,res:Response,next: NextFunction)=>{//to create a requisition and store it in the database
    try{
      const user:User|undefined=req?.user??"";
      const email:string=user?.email??"";
      const role = user?.role??"";
      if (role !== roles.HIRING_MANAGER){
        return res.error("You donot have access to create requisition",undefined,undefined,403)
      }
      const { error, value } = requisitionSchema.validate(req?.body); //joi validations for userInput
      if (error) {
        const errorData=error.details.map((detail) => detail.message)
        return res.error("The request body is invalid or missing required fields",errorData,'REQUISITION-POST',400);
      }
      const {jobDescription,band,grade,title,skills,businessUnit,panelists,interviewRounds,location} = value??{jobDescription:"", band:"", grade:"", title:"", skills:[], businessUnit:"",panelists:[],interviewRounds:[],location:""}; 

      const requisitionID =uuidv4();
      const requisitionObject = {requisitionID,jobDescription,band,grade,title,skills,businessUnit,panelists,interviewRounds,location,createdBy:email,updatedBy:email}
      const response: IRequisition | undefined = await service.create(requisitionObject) //currently adding the requisition to array

      // send Mail to the HR,BU,Finance using AWS SES


      return res.success("Job requisitions created succesfully",response,201)

    }catch(err:any){
      next(err);
    }
  }) 

  return router;
}

export default requisition;
