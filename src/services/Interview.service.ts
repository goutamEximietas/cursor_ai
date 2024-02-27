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
            return await this.repository.readByPannelistEmail(panelistEmail);
        } catch (error) {
            throw new Error('Failed to fetch interview details: ');
        }
      }
    async getFeedbackForApplication(applicationID: string): Promise<any> {

        const interview = await this.repository.findByApplicationID(applicationID);

        if (!interview) {
            return undefined;
        }
        const feedbackID = interview.getDataValue('feedbackID');
        if (!feedbackID) {
            return undefined;
        }
        const feedback = await this.feedbackRepository.readById(feedbackID);
        return feedback;

    }
    public createFeedback({ interviewID,roundName,questionAsked,answers,overallRemarks,skillScores,feedbackStatus,createdAt,createdBy }: FeedbackAttributes){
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

      return this.feedbackRepository.create(newFeedback);
    }
}

  export default InterviewService;