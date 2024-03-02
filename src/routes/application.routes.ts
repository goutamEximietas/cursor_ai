import { Router,Request, Response, NextFunction } from 'express';
import ApplicationService from '../services/Application.service';
import { applicationStatus, roles, requisitionStatus } from '../utils/constants.utils';
import CandidateService from '../services/Candidate.service';
import InterviewService from '../services/Interview.service';
import RequisitionService from '../services/Requisition.service';
// import requisition from './requisition.routes';


function application() {
    const router = Router();  
    const applicationService = new ApplicationService();
    const candidateService = new CandidateService();
    const interviewService = new InterviewService();
    const requisitionService = new RequisitionService();
    // const businessService = new 
  
    router.post('/', async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const {email,role} = (req as any).user;
            if(!email || !role){
                throw Error("Error in reading email and role");
            }
            if(role === roles.HR_RECRUITER){
                const {requisitionID,candidateID} = req.body;
                if(!requisitionID||!candidateID){
                    throw Error("Missing fields");
                }
                let candidateDetails = await candidateService.getCandidateDetails(candidateID);
                if(!candidateDetails){
                    throw Error("Error in reading candidate details");
                }
                const {name,phone,currentCTC,expectedCTC,noticePeriod,resumeFileKey,interviewRounds,location,skills,experience} = (candidateDetails as any).dataValues;
                if(!name||!currentCTC||!expectedCTC||!noticePeriod||!resumeFileKey||!interviewRounds||!location||!skills||!experience){
                    throw Error("Something is not able to be fetched from user details");
                }
                const candidateEmail = (candidateDetails as any).dataValues.email;
                const application = {
                    requisitionID:requisitionID,
                    interviewRounds:interviewRounds,
                    candidateID:candidateID,
                    name:name,
                    email:candidateEmail,
                    phone:phone,
                    currentCTC:currentCTC,
                    expectedCTC:expectedCTC,
                    noticePeriod:noticePeriod,
                    resumeFileKey:resumeFileKey,
                    location:location,
                    skills:skills,
                    experience:experience,
                    applicationStatus:applicationStatus.SCREENING,
                    createdBy:email,
                    updatedBy:email
                }
                const response = await applicationService.createApplication(application as any);
                if(!response){
                    throw Error("Error in creating the application");
                }
                return res.success("Application created successfully",response,200);
            }else{
                throw Error("You are not a Authenticate User to access things");
            }
        } catch (error) {
            next(error)
        }
    });
    router.patch('/',async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const {applicationID,status,requisitionID} = req.body;
            if(!applicationID || !status || !requisitionID){
                throw Error("Missing Fields");
            }
            const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
            if(!requisitionDetails){
                throw Error("error in reading requisition Details");
            }
            const hiringManagerEmail = requisitionDetails?.createdBy;
            if(!hiringManagerEmail){
                throw Error("Unable to read hiring manager");
            }
            const hrRecruiterEmail = requisitionDetails?.hrRecruiter;
            if(!hrRecruiterEmail){
                throw Error("Unable to read HR recruiter or HR recruiter may not be assigned");
            }
            const {email,role} = (req as any).user;
            if(!email || !role){
                throw Error("Unable to read email and role");
            }
            if(role===roles.HIRING_MANAGER && email===hiringManagerEmail){
                const application = await applicationService.readApplication(applicationID);
                if((status===applicationStatus.SCREENSELECT || status===applicationStatus.SCREENREJECT )&& application?.applicationStatus===applicationStatus.SCREENING){
                    const updatedApplication = await applicationService.updateApplication(applicationID,status,application.applicationStatus,email);
                    res.success("Updated successfully",updatedApplication,200);
                }else{
                    throw Error("Invalid Status");
                }
            }else if(role===roles.HR_RECRUITER && email==hrRecruiterEmail){
                const application = await applicationService.readApplication(applicationID);
                if(status===applicationStatus.DIDNOTJOIN && application?.applicationStatus===applicationStatus.OFFERED){
                    const updatedApplication = await applicationService.updateApplication(applicationID,status,application.applicationStatus,email);
                    res.success("Updated successfully",updatedApplication,200);
                }else if(status===applicationStatus.JOINED && application?.applicationStatus===applicationStatus.OFFERED){
                    const updatedApplication = await applicationService.updateApplication(applicationID,status,application.applicationStatus,email);
                    const updateRequisition = await requisitionService.closedStatus(requisitionID,requisitionStatus.CLOSED);
                    if(!updateRequisition || !updatedApplication){
                        throw Error("Error in updating Requisition");
                    }
                    if(!updatedApplication){
                        throw Error("Error in updating Application");
                    }
                    res.success("Updated successfully",updatedApplication,200);
                }else{
                    throw Error("Error in Status you Provided");
                }
            }else{
                throw Error("Unauthorised to this route");
            }
        } catch (error) {
            next(error);
        }
    })

    //done
    router.get('/:applicationID',async(req:Request,res:Response,next:NextFunction)=>{
        const {role,email} = (req as any)?.user;
        const id = req.params.applicationID;
        const application = await applicationService.readApplication(id);
        // const businessUnit = await  
        if(!application){
            throw Error("Unable to read application");
        }
        if(role===roles.BU_OWNER){
            
        }else if(role===roles.FINANCE){

        }else if(role===roles.HEAD_HR){

        }else if(role===roles.HR_RECRUITER){
            // if(email===)// put the email check here
            res.success("Application fetched successfully",application,200);
        }else if(role===roles.HIRING_MANAGER){
            const requisitionDetails = await requisitionService.getRequisitionById((application as any).requisitionID);
            if(!requisitionDetails){
                throw Error("Unable to read requistion details");
            } 
            if(email===requisitionDetails?.createdBy){
                const applicationDetails = {
                    applicationId:application.applicationID,
                    requisitionID:application.requisitionID,
                    interviewRounds:application.interviewRounds,
                    candidateID:application.candidateID,
                    name:application.name,
                    email:application.email,
                    phone:application.phone,
                    resumeFileKey:application.resumeFileKey,
                    applicationStatus:application.applicationStatus,
                    createdBy:application.createdBy,
                    updatedBy:application.updatedBy
                }
                res.success("Application fetched successfully",applicationDetails,200)
            }
        }else if(role===roles.PANELIST){
            const feedbackDetails = await interviewService.getFeedbackPending((application as any).applicationID);
            if(!feedbackDetails){
                throw Error("Error in Reading the feedback details");
            }
            const interviewDetails = await interviewService.getInterviewById((feedbackDetails as any).interviewID);
            if(email===interviewDetails?.interviewer){
                const requisitionDetails = await requisitionService.getRequisitionById((application as any).requisitionID)
                const data = {
                    resumeFileKey:application.resumeFileKey,
                    jobDescriptionFileKey:requisitionDetails?.jobDescriptionFileKey,
                }
                res.success("Application fetched successfully",data,200);
            }
        }
    })
    //done
    router.get('/:applicationID/interviews',async(req:Request,res:Response,next:NextFunction)=>{
        //logic not show the current ctc and expected ctc to hiring department and BU finanace and hr head recruiter but not hiring managers and pannels list do as a whitelisting
        try {
            const id = req.params.applicationID;
            const interviews = await interviewService.readApplicationById(id);
            if(!interviews){
                throw Error("Unable to read interview");
            }
            res.success("Interviews fetched successfully",interviews,200);
        } catch (error) {
            next(error);
        }
        
    })
    //done
    router.get('/',async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const { status=applicationStatus.SCREENING,requisitionID="" }: { status?: string;requisitionID?:string } = req?.query??{status:applicationStatus.SCREENING,requisitionID:""};
            if(!requisitionID || !status){
                throw Error("Missing fields");
            }
            const application = await applicationService.readApplicationByStatus(status,requisitionID);
            if(!application){
                throw Error("Unable to read application");
            }
            res.success("Application fetched successfully",application,200);
        } catch (error) {
            next(error);
        }
    })
    // done
    router.get('/by/:requisitionId',async(req:Request,res:Response,next:NextFunction)=>{
        try {
            // const {email,role} = req.user;
            // if(role===email){

            // }
            const requisitionID = req.params.requisitionId;
            const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
            console.log(requisitionDetails);
            console.log(requisitionDetails?.panelists);
            console.log(requisitionDetails?.hrRecruiter);
            const applications = await applicationService.readApplicationByRequisitionId(requisitionID);
            if(!applications){
                throw Error("Unable to find applications");
            }
            return res.success("Applications fetched successfully",applications,200);
        } catch (error) {
            next(error);
        }
        
    })
    return router;
  }
  
  export default application;