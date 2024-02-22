import { NextFunction, Request, Response, Router } from 'express';
import { Requisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';
import {requisitionSchema} from "../validations/requisitions.validations";
// import { string } from 'joi';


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

  router.post("/",(req:Request,res:Response,next: NextFunction)=>{//to create a requisition and store it in the database
    try{
      const { error, value } = requisitionSchema.validate(req?.body); //joi validations for userInput
      if (error) {
        const errorData=error.details.map((detail) => detail.message)
        return res.error("The request body is invalid or missing required fields",errorData,'REQUISITION-POST',400);
      }
      
      const {jobDescription,band,grade,title,skills,businessUnit,panelists,interviewRounds,location} = value??{jobDescription:"", band:"", grade:"", title:"", skills:[], businessUnit:"",panelists:[],interviewRounds:[],location:""}; 
  
      const requisitionObject = {jobDescription,band,grade,title,skills,businessUnit,panelists,interviewRounds,location}
      const response: Requisition | undefined = service.create(requisitionObject) //currently adding the requisition to array

      // to check if the response is of type Requisition or not 
      // send Mail to the HR,BU,Finance using AWS SES


      return res.success("Job requisitions created succesfully",response)

    }catch(err:any){
      next(err);
    }
  }) 

  return router;
}

export default requisition;
