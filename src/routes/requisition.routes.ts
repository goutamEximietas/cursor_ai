import { NextFunction, Request, Response, Router } from 'express';
import { IRequisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';
import { statusSchema } from '../validations/requisition.validations';
import {requisitionSchema, updateRequisitionSchema,emailSchema} from "../validations/requisitions.validations";
import { roles } from '../utils/constants.utils';
import { sendEmails } from '../utils/sendMail.utils';
import { UserAttributes } from '../database/models/User.models';
import { createPresignedURLForRequisition, getS3DocumentURL } from '../utils/aws.utils';
import ApplicationService from '../services/Application.service';


function requisition() {
  const router = Router();  
  const service = new RequisitionService();
  const applicationService = new ApplicationService();

  router.get('/createPresignedURL',async (req: Request, res: Response, next: NextFunction) => {
    try {
      const getPresignedResponse = await createPresignedURLForRequisition();
      res.success(
        'Successfully created presigned url',
        getPresignedResponse.data,
        200,
      );
    } catch (error) {
      next(error);
    }
  });

  router.get(
    '/:requisitionID',
    async (req: Request, res: Response, next: NextFunction) => {
      //to get the details of each requisition by id.
      try {
        const requisitionID: string = req?.params?.requisitionID ?? '';
        const response: IRequisition | undefined =
          await service.getRequisitionById(requisitionID); //get the requisition details

        // console.log(response.requisitionID)
        const numberOfApplications =
          await applicationService.readNumberOfApplicationsByRequisitionID(
            response?.requisitionID ?? ('' as string),
          );
        // console.log(numberOfApplications)
        // console.log(response);
        if (response) {
          response.dataValues.numberOfApplications = numberOfApplications;
        }

        return res.success('Job requisitions fetched successfully', response);
      } catch (err: any) {
        next(err);
      }
    },
  );

  router.patch(
    '/:requisitionID',
    async (req: Request, res: Response, next: NextFunction) => {
      //to update the verification status of the requisition
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const email: string = user?.email ?? '';
        const requisitionID: string = req?.params?.requisitionID ?? '';
        const { error, value } = statusSchema.validate(req?.body);

        if (error) {
          const errorData = error.details.map((detail) => detail.message);
          return res.error(
            'Please enter a correct verification status',
            errorData,
            'REQUISITION-PATCHJOI-1',
            400,
          );
        }
        const {status,message} = value??{status:"",message:""};
      const response: IRequisition | undefined | string = await service.updateStatus(requisitionID,status,role,email,message);
      if (response === undefined) { //when no requisition present and we are updating
        return res.error("Requisition with this ID not found",{},undefined,400);
      }
      if (typeof response === 'string') {
        return res.error(response, undefined, undefined, 409);
      }

        return res.success('Requisition status updated successfully', response);
      } catch (err: any) {
        next(err);
      }
    },
  );
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    //to create a requisition and store it in the database
    try {
      const user: any = req?.user ?? '';
      const email: string = user?.email ?? '';
      const role = user?.role ?? '';
      // console.info(req.body);
      if (role !== roles.HIRING_MANAGER) {
        return res.error(
          "You don't have access to create requisition",
          undefined,
          undefined,
          403,
        );
      }
      const { error, value } = requisitionSchema.validate(req?.body); //joi validations for userInput
      if (error) {
        const errorData = error.details.map((detail) => detail.message);
        return res.error(
          'The request body is invalid or missing required fields',
          errorData,
          'REQUISITION-POST',
          400,
        );
      }
      const {jobDescriptionFileKey,band,grade,title,skills,businessUnit,panelists,interviewRounds,location,minExperience,maxExperience} = value??{jobDescriptionFileKey:{key:"",type:""}, band:"", grade:"", title:"", skills:[], businessUnit:"",panelists:[],interviewRounds:[],location:"",minExperience:0,maxExperience:0}; 

      const requisitionObject = {
        jobDescriptionFileKey,
        band,
        grade,
        title,
        skills,
        businessUnit,
        panelists,
        interviewRounds,
        location,
        minExperience,
        maxExperience,
        createdBy: email,
        updatedBy: email,
      };
      // console.log(requisitionObject)
      const response: IRequisition = await service.create(requisitionObject);

      // send Mail to the HR,BU,Finance
      // const emailObject = {businessUnit}; //to store the businessUnit
      const buDetails = await service.getEmailAndNameOfBU(businessUnit);
      const HEAD_HRDetails = await service.getDetails(roles.HEAD_HR);
      const FINANCEDetails = await service.getDetails(roles.FINANCE);

      // console.log(buDetails,HEAD_HRDetails,FINANCEDetails);

      const emailDetails = [
        buDetails,
        HEAD_HRDetails,
        FINANCEDetails,
      ] as UserAttributes[];
      sendEmails(emailDetails, response); //and this too
      return res.success(
        'Job requisitions created successfully',
        response,
        201,
      );
    } catch (err: any) {
      next(err);
    }
  }); 

  router.delete("/:requisitionID",async (req: Request, res: Response, next: NextFunction) => { //to delete a requisition. This can be done by HIRING_MANAGER only
    try {
      const user:any=req?.user??"";
      const email:string=user?.email??"";
      const role = user?.role??"";
      const requisitionID:string = req?.params?.requisitionID??"";
      if (role !== roles.HIRING_MANAGER){
        return res.error("You donot have access to delete requisition",undefined,"REQUISITION-DELETE_ID",403)
      }
      const response: IRequisition| string = await service.deleteByID(requisitionID,email); 

      if (typeof response ==='string'){
        return res.success(response,{});
      }
      
      return res.success("Job requisition deleted succesfully",response);
    } catch (err: any) {
      next(err);
    }
  });

  router.put("/:requisitionID", async (req: Request, res: Response, next: NextFunction) =>{//to update te details of a requisition
    try{
      const user:any=req?.user??"";
      const email:string=user?.email??"";
      const role = user?.role??"";
      const requisitionID:string = req?.params?.requisitionID??"";
      if (role === roles.HIRING_MANAGER){
        const { error, value } = updateRequisitionSchema.validate(req?.body); //joi validations for userInput
        if (error) {
          const errorData=error.details.map((detail) => detail.message)
          return res.error("The request body is invalid or missing required fields",errorData,'REQUISITION-PUT',400);
        }
        const {skills,panelists,interviewRounds} = value??{ skills:[],panelists:[],interviewRounds:[]}; 

        const requisitionObject = {skills,panelists,interviewRounds}
        const response: IRequisition | string = await service.updateByID(requisitionID,requisitionObject,email)

        if (typeof response ==='string'){
          return res.success(response,{});
        }
        return res.success("Job requisition updated succesfully",response,200);
      }
      else if(role === roles.HEAD_HR){
        const { error, value } = emailSchema.validate(req?.body); //joi validations for userInput
        if (error) {
            const errorData=error.details.map((detail) => detail.message)
            return res.error("The request body is invalid or missing required fields",errorData,'REQUISITIONS-HRASSIGN',400);
        }

        const { hrRecruiter } = value??{hrRecruiter:""}; 

        const response:IRequisition | string |undefined = await service.assignHrRecruiter(requisitionID,hrRecruiter,email);
         
        if (typeof response ==='string'){
            return res.error(response,undefined,'REQUISITIONS-PATCHHR',500)
        }
        return res.success("HR-Recruiter assigned succesfully",response)

      }
      else{
        return res.error("You donot have access to update requisition",undefined,undefined,403)
      }
    }catch(err:any){
      next(err);
    }
  }) 

  //Api for updating all the details by everyone except panelist
  router.put("/all/:requisitionID", async (req: Request, res: Response, next: NextFunction) =>{//to update te details of a requisition
    try{
      const user:any=req?.user??"";
      const email:string=user?.email??"";
      const role = user?.role??"";
      const requisitionID:string = req?.params?.requisitionID??"";
      if(role===roles.PANELIST){
        return res.error("You do not have access to update requisition",undefined,undefined,403)
      }
      const { error, value } = requisitionSchema.validate(req?.body); //joi validations for userInput
      if (error) {
        const errorData = error.details.map((detail) => detail.message);
        return res.error(
          'The request body is invalid or missing required fields',
          errorData,
          'REQUISITION-PUT',
          400,
        );
      }
      const {jobDescriptionFileKey,band,grade,title,skills,panelists,interviewRounds,location,minExperience,maxExperience} = value??{jobDescriptionFileKey:{key:"",type:""}, band:"", grade:"", title:"", skills:[], businessUnit:"",panelists:[],interviewRounds:[],location:"",minExperience:0,maxExperience:0};
      const requisitionObject = {
        jobDescriptionFileKey,
        band,
        grade,
        title,
        skills,
        panelists,
        interviewRounds,
        location,
        minExperience,
        maxExperience,
        updatedBy: email,
      };
        const response: IRequisition | string = await service.updateAllByID(requisitionID,requisitionObject)
        if (typeof response ==='string'){
          return res.success(response,{});
        }
        if(Object.keys(response).length === 0){
          return res.error("Requisition can not be update at this stage",null,'REQUISITION-PUT',500);
        }
        return res.success("Job requisition updated successfully",response,200);      
    }catch(err:any){
      next(err);
    }
  })

  
  router.get('/:requisitionID/jobDescription',async (req: Request, res: Response, next: NextFunction) => {
      try {
        // console.log({ key: req?.body?.key ?? '' });
        const requisitionID: string = req?.params?.requisitionID ?? "";
        const getRequisitionDetails = await service.getRequisitionDetails(requisitionID);
        let key = req?.body?.key??"";
        // console.log(getRequisitionDetails)
        if (getRequisitionDetails && 'jobDescriptionFileKey' in getRequisitionDetails) {
          key = getRequisitionDetails?.jobDescriptionFileKey?.key;
        }
        const getPresignedResponse = await getS3DocumentURL({ Key: key });
        const data={
          presignedURL: getPresignedResponse.data
        }
        res.success(
          'Succcessfuly created presigned url',
          data,
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );

  // router.patch("/:requisitionID/hr-assignments",async (req:Request,res:Response,next:NextFunction)=>{
  //   try{
  //       const requisitionID = req?.params?.requisitionID??"";
  //       const user:any = req?.user??"";
  //       const role:string = user?.role??"";
        // const hrRecruiter = req?.body?.hrRecruiter??"";
        // const { error, value } = emailSchema.validate(req?.body); //joi validations for userInput
        // if (error) {
        //     const errorData=error.details.map((detail) => detail.message)
        //     return res.error("The request body is invalid or missing required fields",errorData,'REQUISITIONS-HRASSIGN',400);
        // }

        // const { hrRecruiter } = value??{hrRecruiter:""}; 
        
        // if (role !==roles.HEAD_HR){
        //     return res.error("You donot have access to update requisition",undefined,undefined,403)
        // }
        // const response:IRequisition | string |undefined = await service.assignHrRecruiter(requisitionID,hrRecruiter);
         
        // if (typeof response ==='string'){
        //     return res.error(response,undefined,'REQUISITIONS-PATCHHR',500)
        // }
        // if (typeof response==='undefined'){
        //     return res.error("Requisition with this ID not found",undefined,undefined,404)
        // }
        // return res.success("HR-Recruiter assigned succesfully",response)
    // }catch(err){
    //     next(err)
    // }
// })
  

  return router;
}

export default requisition;
