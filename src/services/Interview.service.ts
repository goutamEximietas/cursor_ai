import { InteviewRepository } from '../database/repositories/InterviewRepository';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import { InterviewAttributes } from '../database/models/Interview.models';
import { FeedbackAttributes } from '../database/models/Feedback.models';

class InterviewService {
    private repository: InteviewRepository = new InteviewRepository();
    private feedbackRepository : FeedbackRepository = new FeedbackRepository();
   // methods
    async createInterview({ requisitionID, applicationID, roundName, roundNumber, interviewTime, interviewLink, interviewer, createdAt, createdBy, updatedBy  }: InterviewAttributes) {
      const newInterview: InterviewAttributes = {
        requisitionID, 
        applicationID, 
        roundName, 
        roundNumber, 
        interviewTime, 
        interviewLink, 
        interviewer, 
        createdAt, 
        createdBy, 
        updatedBy
      };

      return await this.repository.create(newInterview);
    }
    async getInterviewsForPanelist(panelistEmail: string): Promise<any>  {
         try {
            const panalistInterview = await this.repository.readByPannelistEmail(panelistEmail);
            if (!panalistInterview) {
              throw { statusCode: 404, message: 'no interview found' };
            }
            return panalistInterview;
        } catch (error) {
            throw new Error('Failed to fetch interview details: ');
        }
      }
    async getFeedbackForApplication(applicationID: string): Promise<any> {
      try{
        const interviews = await this.repository.findByApplicationID(applicationID);
        if (!interviews || interviews.length === 0) {
            return undefined;
        }
        const feedbackPromises = interviews.map(async (interview) => {
            const feedbackID = interview.getDataValue('interviewID');
            if (!feedbackID) {
                return undefined;
            }
            return await this.feedbackRepository.readById(feedbackID);
        });
        const feedbackList = await Promise.all(feedbackPromises);
        return feedbackList.filter((feedback) => feedback !== undefined);
      }catch(error){
        throw new Error('Failed to fetch feedback details ');
      }
    }
    async createFeedback({ interviewID,roundName,questionAsked,answers,overallRemarks,skillScores,feedbackStatus,createdAt,createdBy }: FeedbackAttributes){
      const newFeedback: FeedbackAttributes = {
        interviewID,
        roundName,
        questionAsked,
        answers,
        overallRemarks,
        skillScores,
        feedbackStatus,
        createdAt,
        createdBy,
      };

      return await this.feedbackRepository.create(newFeedback);
    }
    async getInterviewDetails(interviewID: string): Promise<any>{
      try {
        const interviewDetails = await this.repository.readById(interviewID);
        if (!interviewDetails) {
          throw { statusCode: 404, message: 'interviewID not found' };
        }
        return interviewDetails;
      } catch (error: any) {
        throw error;
      }
    }
}

  export default InterviewService;