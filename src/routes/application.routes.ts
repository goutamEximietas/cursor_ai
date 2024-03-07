import { Router,Request, Response, NextFunction } from 'express';
import ApplicationService from '../services/Application.service';
import { applicationStatus, roles, requisitionStatus } from '../utils/constants.utils';
import CandidateService from '../services/Candidate.service';
import InterviewService from '../services/Interview.service';
import RequisitionService from '../services/Requisition.service';
import UserService from '../services/User.service';
import { InterviewAttributes } from '../database/models/Interview.models';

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
                return res.error("Error in reading email and role", null, 'AP-RO-1', 500);
            }
            const {requisitionID,candidateID} = req?.body??{requisitionID:"",candidateID:""};
                if(!requisitionID||!candidateID){
                    return res.error("Missing fields", null, 'Bad Request', 400);
                }
            const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
            if(!requisitionDetails){
                return res.error("Error in fetching requisition details", null, 'AP-RO-2', 500);
            }
            if(role === roles?.HR_RECRUITER && email===requisitionDetails?.hrRecruiter && requisitionDetails?.buApprovalStatus===requisitionStatus?.APPROVED && requisitionDetails?.financeApprovalStatus===requisitionStatus?.APPROVED && requisitionDetails?.hrApprovalStatus===requisitionStatus?.APPROVED){
                let candidateDetails = await candidateService.getCandidateDetails(candidateID);               
                if(!candidateDetails){
                    return res.error("Error in reading candidate details", null, 'AP-RO-3', 500);
                }
                const {name="",phone={},currentCTC="",expectedCTC="",noticePeriod="",resumeFileKey={},location="",skills="",experience=""} = (candidateDetails as any)                
                if(!name||!phone||!currentCTC||!expectedCTC||!noticePeriod||!resumeFileKey||!location||!skills||!experience){
                    return res.error("Something is not able to be fetched from user details", null, 'INTERNAL_SERVER_ERROR', 500);
                }
                const candidateEmail = (candidateDetails as any)?.email??"";
                if(!candidateEmail){
                    return res.error("Unable to fetch Candidate email", null, 'AP-RO-4', 500);
                }
                const application = {
                    requisitionID:requisitionID,
                    interviewRounds:[{}],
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
                    return res.error("Error in creating the application", null, 'AP-RO-5', 500);
                }
                return res.success("Application created successfully",response,200);
            }else{
                return res.error("You are not a Authenticate User to access things", null, 'INTERNAL_SERVER_ERROR', 500);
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
                return res.error("Missing Fields", null, 'Bad Request', 400);
            }
            const application = await applicationService.readApplication(applicationID);
            if(!application){
                return res.error("Unable to fetch the application details", null, 'AP-RO-6', 500);
            }
            
            const requisitionDetails = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
            if(!requisitionDetails){
                return res.error("error in reading requisition Details", null, 'AP-RO-7', 500);
            }
            const hiringManagerEmail = requisitionDetails?.createdBy??"";
            if(!hiringManagerEmail){
                return res.error("Unable to read hiring manager", null, 'AP-RO-8', 500);
            }
            const hrRecruiterEmail = requisitionDetails?.hrRecruiter??"";
            if(!hrRecruiterEmail){
                return res.error("Unable to read HR recruiter or HR recruiter may not be assigned", null, 'AP-RO-9', 500);
            }
            const {email,role} = (req as any)?.user??{email:"",role:""};
            if(!email || !role){
                return res.error("Unable to read email and role", null, 'AP-RO-10', 500);
            }
            if(role===roles?.HIRING_MANAGER && email===hiringManagerEmail){
                if((status===applicationStatus?.SCREEN_SELECT || status===applicationStatus?.SCREEN_REJECT )&& application?.applicationStatus===applicationStatus?.SCREENING){                    
                    const updatedApplicationStatus = await applicationService.updateApplication(applicationID,status,application.applicationStatus,email);
                    if(!updatedApplicationStatus){
                        return res.error("Error in updating application", null, 'AP-RO-11', 500);
                    }
                    res.success("Updated successfully",updatedApplicationStatus,200);
                }else{
                    return res.error("Invalid Status", null, 'AP-RO-12', 500);
                }
            }else if(role===roles?.HR_RECRUITER && email===hrRecruiterEmail){
                if(status===applicationStatus?.DID_NOT_JOIN && application?.applicationStatus===applicationStatus?.OFFERED){
                    const updatedApplication = await applicationService.updateApplication(applicationID,status,application?.applicationStatus??"",email);
                    res.success("Updated successfully",updatedApplication,200);
                }else if(status===applicationStatus.JOINED && application?.applicationStatus===applicationStatus.OFFERED){
                    const updatedApplication = await applicationService.updateApplication(applicationID,status,application?.applicationStatus??"",email);
                    if(!updatedApplication){
                        return res.error("Error in updating Application", null, 'AP-RO-13', 500);
                    }
                    const requisitionId = application?.requisitionID??"";
                    if(!requisitionId){
                        return res.error("Requisition is id is not provided", null, 'AP-RO-14', 500);
                    }
                    const updateRequisition = await requisitionService.closedStatus(requisitionId as any,requisitionStatus?.CLOSED??"");
                    if(!updateRequisition){
                        return res.error("Error in updating Requisition", null, 'AP-RO-15', 500);
                    }
                    res.success("Updated successfully",updatedApplication,200);
                }else{
                    return res.error("Error in Status you Provided", null, 'AP-RO-16', 500);
                }
            }else{
                return res.error("Unauthorized to this route", null, 'AP-RO-17', 500);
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
                return res.error("Invalid role and email", null, 'AP-RO-18', 500);
            }
            const applicationId = req?.params?.applicationID??"";
            if(!applicationId){
                return res.error("Parameter application id is missing", null, 'Bad Request', 400);
            }
            const application = await applicationService.readApplication(applicationId);
            if(!application){
                return res.error("Unable to read application", null, 'AP-RO-19', 500);
            }
            const requisition = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
            if(!requisition){
                return res.error("Unable to read requisition", null, 'AP-RO-20', 500);
            }
            if(role===roles?.BU_OWNER){
                const businessUnitEmail = await requisitionService.getBusinessUnitEmail((requisition as any)?.businessUnit??"");
                if(!businessUnitEmail){
                    return res.error("Unable to find the business Unit Email", null, 'AP-RO-21', 500);
                }
                if(email===businessUnitEmail){
                    return res.success("Application fetched Successfully",application,200);
                }
            }else if(role===roles?.FINANCE || role===roles?.HEAD_HR){
                const userDetails = await userService.readUser(email);
                if(!userDetails){
                    return res.error("Unable to fetch the User Details", null, 'AP-RO-22', 500);
                }
                if(userDetails?.email===email){
                    return res.success("Application fetched Successfully",application,200);
                }
            }else if(role===roles?.HR_RECRUITER && requisition?.hrRecruiter===email){
                return res.success("Application fetched successfully",application,200);
            }else if(role===roles?.HIRING_MANAGER && email===requisition?.createdBy){
                const requisitionDetails = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
                if(!requisitionDetails){
                    return res.error("Unable to read requisition details", null, 'AP-RO-23', 500);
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
                    return res.success("Application fetched successfully",applicationDetails,200);
                }
            }else if(role===roles.PANELIST){
                const feedbackDetails = await interviewService.getFeedbackPending((application as any)?.applicationID??"");
                if(!feedbackDetails){
                    return res.error("Error in Reading the feedback details of this application", null, 'AP-RO-24', 500);
                }
                const interviewDetails = await interviewService.getInterviewById((feedbackDetails as any)?.interviewID??"");
                if(!interviewDetails){
                    return res.error("Unable to read interview details", null, 'AP-RO-25', 500);
                }
                if(email===interviewDetails?.interviewer){
                    const requisitionDetails = await requisitionService.getRequisitionById((application as any)?.requisitionID??"");
                    if(!requisitionDetails){
                        return res.error("Unable to read requisition Details", null, 'AP-RO-26', 500);
                    }
                    const data = {
                        resumeFileKey:application?.resumeFileKey??"",
                        jobDescriptionFileKey:requisitionDetails?.jobDescriptionFileKey??"",
                    }
                    return res.success("Application fetched successfully",data,200);
                }
            }else{
                return res.error("You are a unauthorized Person to access this route", null, 'AP-RO-27', 500);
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
                return res.error("id is not provided", null, 'AP-RO-28', 500);
            }
            const requisitionDetails = await requisitionService.getRequisitionById(applicationId);
            if(!requisitionDetails){
                return res.error("Unable to fetch the requisition details", null, 'AP-RO-29', 500);
            }
            if((role === roles?.HIRING_MANAGER && email===requisitionDetails?.createdBy) || (role === roles?.HR_RECRUITER && email === requisitionDetails?.hrRecruiter)){
                const interviews = await interviewService.readApplicationById(applicationId);
                if(!interviews){
                    return res.error("Unable to read interview", null, 'AP-RO-30', 500);
                }
                let interviewsDetails:any[] = [];
                for(const interview of (interviews as InterviewAttributes[])){
                    const feedbackDetails = await interviewService.readFeedbackByInterviewId(interview.interviewID as any);
                    if(!feedbackDetails){
                        return res.error("Unable to read feedback details",null,'AP-RO-31');
                    }
                    interview.feedbackStatus = feedbackDetails.feedbackStatus;
                    interviewsDetails.push(interview);
                }
                return res.success("Interviews fetched successfully",interviewsDetails,200);
            }else{
                return res.error("Unauthorized to access this route", null, 'AP-RO-32', 500);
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
                return res.error("role and email is not valid", null, 'AP-RO-32', 500);
            }
            const { status="",requisitionID, page = 1 , pageSize = 10 }: { status?: string;requisitionID?:string;page?: number; pageSize?: number } = req?.query??{status:"",requisitionID:"",page:1,pageSize:10};
            if(!requisitionID){
                return res.error("Missing requisition id", null, 'Bad Request', 400);
            }else if(!status && requisitionID && role === roles?.HR_RECRUITER){
                const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
                if(!requisitionDetails){
                    return res.error("Unable to fetch the requisition details", null, 'AP-RO-33', 500);
                }
                if(!requisitionDetails?.hrRecruiter){
                    return res.error("Hr recruiter is not assigned yet", null, 'AP-RO-34', 500);
                }
                if(email === requisitionDetails?.hrRecruiter){
                    const applications = await applicationService.readApplicationByRequisitionId(requisitionID,page,pageSize);
                    if(!applications){
                        return res.error("Unable to find applications", null, 'AP-RO-35', 500);
                    }
                    return res.success("Applications fetched successfully",applications,200);
                }
            }else if(requisitionID && status){
                const requisitionDetails = await requisitionService.getRequisitionById(requisitionID);
                if(!requisitionDetails){
                    return res.error("Unable to fetch the requisition", null, 'AP-RO-36', 500);
                }
                if((status === applicationStatus?.SCREENING && role === roles?.HIRING_MANAGER && email===requisitionDetails?.createdBy)||(role === roles?.HR_RECRUITER && email === requisitionDetails?.hrRecruiter)){
                    const applications = await applicationService.readApplicationByStatus(status,requisitionID,page,pageSize);
                    if(!applications){
                        return res.error("Unable to read applications", null, 'AP-RO-37', 500);
                    }
                    return res.success("Applications fetched successfully",applications,200);
                }else{
                    return res.error("status is invalid or unauthorized to access this route", null, 'AP-RO-38', 500);
                }
            }else{
                return res.error("Unauthorized to access this route", null, 'AP-RO-38', 500);
            }
        } catch (error) {
            next(error);
        }
    })
    return router;
  }
  
  export default application;