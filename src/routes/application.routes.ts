import { Router,Request, Response, NextFunction } from 'express';
import ApplicationService from '../services/Application.service';
import { applicationStatus, roles, requisitionStatus } from '../utils/constants.utils';
import CandidateService from '../services/Candidate.service';
import InterviewService from '../services/Interview.service';
import RequisitionService from '../services/Requisition.service';
import UserService from '../services/User.service';

function application() {
    const router = Router();  
    const applicationService = new ApplicationService();
    const candidateService = new CandidateService();
    const userService = new UserService();
    const interviewService = new InterviewService();
    const requisitionService = new RequisitionService();
    
    // test done
    router.post('/', async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const {email,role} = (req as any)?.user??{email:"",role:""};
            if(!email || !role){
                throw Error("Error in reading email and role");
            }
            const {requisitionID,candidateID} = req?.body??{requisitionID:"",candidateID:""};
                if(!requisitionID||!candidateID){
                    throw Error("Missing fields");
                }
            const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
            if(!requisitionDetails){
                throw Error("Error in fetching requisition details");
            }
            if(role === roles?.HR_RECRUITER && email===requisitionDetails?.hrRecruiter && requisitionDetails?.buApprovalStatus===requisitionStatus?.APPROVED && requisitionDetails?.financeApprovalStatus===requisitionStatus?.APPROVED && requisitionDetails?.hrApprovalStatus===requisitionStatus?.APPROVED){
                let candidateDetails = await candidateService.getCandidateDetails(candidateID);               
                if(!candidateDetails){
                    throw Error("Error in reading candidate details");
                }
                const {name="",phone={},currentCTC="",expectedCTC="",noticePeriod="",resumeFileKey={},location="",skills="",experience=""} = (candidateDetails as any)                
                if(!name||!phone||!currentCTC||!expectedCTC||!noticePeriod||!resumeFileKey||!location||!skills||!experience){
                    throw Error("Something is not able to be fetched from user details");
                }
                const candidateEmail = (candidateDetails as any)?.email??"";
                if(!candidateEmail){
                    throw Error("Unable to fetch Candidate email");
                }
                const application = {
                    requisitionID:requisitionID,
                    interviewRounds:[],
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
                    applicationStatus:applicationStatus?.SCREENING??"SCREENING",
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
    // test
    router.patch('/',async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const {applicationID,status} = req?.body??{applicationID:"",status:""};
            if(!applicationID || !status){
                throw Error("Missing Fields");
            }
            const application = await applicationService.readApplication(applicationID);
            if(!application){
                throw Error("Unable to fetch the application details");
            }
            
            const requisitionDetails = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
            if(!requisitionDetails){
                throw Error("error in reading requisition Details");
            }
            const hiringManagerEmail = requisitionDetails?.createdBy??"";
            if(!hiringManagerEmail){
                throw Error("Unable to read hiring manager");
            }
            const hrRecruiterEmail = requisitionDetails?.hrRecruiter??"";
            if(!hrRecruiterEmail){
                throw Error("Unable to read HR recruiter or HR recruiter may not be assigned");
            }
            const {email,role} = (req as any)?.user??{email:"",role:""};
            if(!email || !role){
                throw Error("Unable to read email and role");
            }
            if(role===roles?.HIRING_MANAGER && email===hiringManagerEmail){
                if((status===applicationStatus?.SCREENSELECT || status===applicationStatus?.SCREENREJECT )&& application?.applicationStatus===applicationStatus?.SCREENING){                    
                    const updatedApplicationStatus = await applicationService.updateApplication(applicationID,status,application.applicationStatus,email);
                    if(!updatedApplicationStatus){
                        throw Error("Error in updating application");
                    }
                    res.success("Updated successfully",updatedApplicationStatus,200);
                }else{
                    throw Error("Invalid Status");
                }
            }else if(role===roles?.HR_RECRUITER && email===hrRecruiterEmail){
                if(status===applicationStatus?.DIDNOTJOIN && application?.applicationStatus===applicationStatus?.OFFERED){
                    const updatedApplication = await applicationService.updateApplication(applicationID,status,application?.applicationStatus??"",email);
                    res.success("Updated successfully",updatedApplication,200);
                }else if(status===applicationStatus.JOINED && application?.applicationStatus===applicationStatus.OFFERED){
                    const updatedApplication = await applicationService.updateApplication(applicationID,status,application?.applicationStatus??"",email);
                    if(!updatedApplication){
                        throw Error("Error in updating Application");
                    }
                    const requisitionId = application?.requisitionID??"";
                    if(!requisitionId){
                        throw Error("Requisition is id is not provided");
                    }
                    const updateRequisition = await requisitionService.closedStatus(requisitionId as any,requisitionStatus?.CLOSED??"");
                    if(!updateRequisition){
                        throw Error("Error in updating Requisition");
                    }
                    res.success("Updated successfully",updatedApplication,200);
                }else{
                    throw Error("Error in Status you Provided");
                }
            }else{
                throw Error("Unauthorized to this route");
            }
        } catch (error) {
            next(error);
        }
    })

    //test done
    router.get('/:applicationID',async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const {role,email} = (req as any)?.user??{role:"",email:""};
            if(!role||!email){
                throw Error("Invalid role and email");
            }
            const applicationId = req?.params?.applicationID??"";
            if(!applicationId){
                throw Error("Parameter application id is missing");
            }
            const application = await applicationService.readApplication(applicationId);
            if(!application){
                throw Error("Unable to read application");
            }
            const requisition = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
            if(!requisition){
                throw Error("Unable to read requisition");
            }
            if(role===roles?.BU_OWNER){
                const businessUnitEmail = await requisitionService.getBusinessUnitEmail((requisition as any)?.businessUnit??"");
                if(!businessUnitEmail){
                    throw Error("Unable to find the business Unit Email");
                }
                if(email===businessUnitEmail){
                    return res.success("Application fetched Successfully",application,200);
                }
            }else if(role===roles?.FINANCE || role===roles?.HEAD_HR){
                const userDetails = await userService.readUser(email);
                if(!userDetails){
                    throw Error("Unable to fetch the User Details");
                }
                if(userDetails?.email===email){
                    return res.success("Application fetched Successfully",application,200);
                }
            }else if(role===roles?.HR_RECRUITER && requisition?.hrRecruiter===email){
                res.success("Application fetched successfully",application,200);
            }else if(role===roles?.HIRING_MANAGER && email===requisition?.createdBy){
                const requisitionDetails = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
                if(!requisitionDetails){
                    throw Error("Unable to read requisition details");
                } 
                if(email===requisitionDetails?.createdBy){
                    const applicationDetails = {
                        applicationId:application?.applicationID??"",
                        requisitionID:application?.requisitionID??"",
                        interviewRounds:application?.interviewRounds??"",
                        candidateID:application?.candidateID??"",
                        name:application?.name??"",
                        email:application?.email??"",
                        phone:application?.phone??"",
                        resumeFileKey:application?.resumeFileKey??"",
                        applicationStatus:application?.applicationStatus??"",
                        createdBy:application?.createdBy??"",
                        updatedBy:application?.updatedBy??""
                    }
                    res.success("Application fetched successfully",applicationDetails,200);
                }
            }else if(role===roles.PANELIST){
                const feedbackDetails = await interviewService.getFeedbackPending((application as any)?.applicationID??"");
                if(!feedbackDetails){
                    throw Error("Error in Reading the feedback details of this application");
                }
                const interviewDetails = await interviewService.getInterviewById((feedbackDetails as any)?.interviewID??"");
                if(!interviewDetails){
                    throw Error("Unable to read interview details");
                }
                if(email===interviewDetails?.interviewer){
                    const requisitionDetails = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
                    if(!requisitionDetails){
                        throw Error("Unable to read requisition Details");
                    }
                    const data = {
                        resumeFileKey:application?.resumeFileKey??"",
                        jobDescriptionFileKey:requisitionDetails?.jobDescriptionFileKey??"",
                    }
                    res.success("Application fetched successfully",data,200);
                }
            }else{
                throw Error("You are a unauthorized Person to access this route");
            }
        } catch (error) {
            next(error);
        }
    })
    // test done
    router.get('/:applicationID/interviews',async(req:Request,res:Response,next:NextFunction)=>{
        const {email="",role=""} = (req as any)?.user;
        try {
            const applicationId = req?.params?.applicationID??"";
            if(!applicationId){
                throw Error("id is not provided");
            }
            const requisitionDetails = await requisitionService.getRequisitionById(applicationId);
            if(!requisitionDetails){
                throw Error("Unable to fetch the requisition details");
            }
            if((role === roles?.HIRING_MANAGER && email===requisitionDetails?.createdBy) || (role === roles?.HR_RECRUITER && email === requisitionDetails?.hrRecruiter)){
                const interviews = await interviewService.readApplicationById(applicationId);
                if(!interviews){
                    throw Error("Unable to read interview");
                }
                res.success("Interviews fetched successfully",interviews,200);
            }else{
                throw Error("Unauthorized to access this route");
            }
        } catch (error) {
            next(error);
        }
    })
    //test done
    router.get('/',async(req:Request,res:Response,next:NextFunction)=>{
        try {
            const {role,email} = (req as any)?.user??{role:"",email:""};
            if(!role || !email){
                throw Error("role and email is not valid");
            }
            const { status="",requisitionID }: { status?: string;requisitionID?:string } = req?.query??{status:"",requisitionID:""};
            if(!requisitionID){
                throw Error("Missing requisition id");
            }else if(!status && requisitionID && role === roles?.HR_RECRUITER){
                const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
                if(!requisitionDetails){
                    throw Error("Unable to fetch the requisition details");
                }
                if(!requisitionDetails?.hrRecruiter){
                    throw Error("Hr recruiter is not assigned yet");
                }
                if(email === requisitionDetails?.hrRecruiter){
                    const applications = await applicationService.readApplicationByRequisitionId(requisitionID);
                    if(!applications){
                        throw Error("Unable to find applications");
                    }
                    return res.success("Applications fetched successfully",applications,200);
                }
            }else if(requisitionID && status){
                const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
                if(!requisitionDetails){
                    throw Error("Unable to fetch the requisition");
                }
                if((status === applicationStatus?.SCREENING && role === roles?.HIRING_MANAGER && email===requisitionDetails?.createdBy)||(role === roles?.HR_RECRUITER && email === requisitionDetails?.hrRecruiter)){
                    const applications = await applicationService.readApplicationByStatus(status,requisitionID);
                    if(!applications){
                        throw Error("Unable to read applications");
                    }
                    res.success("Applications fetched successfully",applications,200);
                }else{
                    throw Error("status is invalid or unauthorized to access this route");
                }
            }else{
                throw Error("Unauthorized to access this route");
            }
        } catch (error) {
            next(error);
        }
    })
    return router;
  }
  
  export default application;