import { InteviewRepository } from '../database/repositories/InterviewRepository';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import { InterviewAttributes } from '../database/models/Interview.models';
import { FeedbackAttributes } from '../database/models/Feedback.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import { applicationStatus } from '../utils/constants.utils';
// import { feedbackStatus } from '../utils/constants.utils';
// import RequisitionRepository from '../database/repositories/RequisitionRepository';

export interface IFeedbackUpdate {
  interviewID: number;
  applicationID: number;
  roundName: string;
  roundNumber: number;
  feedback: Record<string, any>;
  overallRemarks: string;
  feedbackStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
}
class InterviewService {
  private repository: InteviewRepository = new InteviewRepository();
  private feedbackRepository: FeedbackRepository = new FeedbackRepository();
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  // private requisitionRepository : RequisitionRepository = new RequisitionRepository();
  // methods
  async createInterview({
    requisitionID,
    applicationID,
    roundName,
    roundNumber,
    interviewStartTime,
    interviewEndTime,
    date,
    interviewLink,
    interviewer,
    createdAt,
    createdBy,
    updatedBy,
  }: InterviewAttributes) {
    try {
      const newInterview: InterviewAttributes = {
        requisitionID,
        applicationID,
        roundName,
        roundNumber,
        interviewStartTime,
        interviewEndTime,
        date,
        interviewLink,
        interviewer,
        createdAt,
        createdBy,
        updatedBy,
      };
      const interview = await this.repository.create(newInterview);
      const application = await this.applicationRepository.readById(
        applicationID as any,
      );
      let newApplicationStatus = '';
      if (application?.applicationStatus === applicationStatus.SCREEN_SELECT) {
        newApplicationStatus = `IIP${roundNumber}SCH`;
      } else if (roundNumber === undefined) {
        newApplicationStatus = applicationStatus.OFFER_DISCUSSION;
      } else {
        newApplicationStatus = `IIP${roundNumber}SCH`;
      }
      if (newApplicationStatus) {
        await this.applicationRepository.updateStatus(
          applicationID as any,
          newApplicationStatus,
          application?.applicationStatus as any,
          updatedBy as any,
        );
      }
      return interview;
    } catch (error) {
      throw error;
    }
  }
  async getInterviewsForPanelist(
    panelistEmail: string,
    page: number,
    pageSize: number,
  ): Promise<any> {
    try {
      // this.validatePaginationParameters(page, pageSize);
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      const panelistInterviews =
        await this.repository.readByPanelistEmail(panelistEmail);
      if (!panelistInterviews || panelistInterviews.length === 0) {
        throw { statusCode: 400, message: 'No interviews found' };
      }
      const paginatedInterviews = [];
      for (const interview of panelistInterviews) {
        const name = await this.applicationRepository.getApplicantNameById(
          interview.applicationID as any,
        );
        paginatedInterviews.push({ ...interview, name });
      }
      const paginatedResult = paginatedInterviews.slice(startIndex, endIndex);
      return paginatedResult;
    } catch (error) {
      console.log({ error });
      throw new Error('Failed to fetch interview details: ');
    }
  }
  async validatePaginationParameters(
    page: number,
    pageSize: number,
  ): Promise<void> {
    try {
      if (isNaN(page) || isNaN(pageSize) || page <= 0 || pageSize <= 0) {
        throw { statusCode: 400, message: 'Invalid pagination parameters' };
      }
      return;
    } catch (err) {
      throw err;
    }
  }
  async getFeedbackForApplication(applicationID: string): Promise<any> {
    try {
      const feedbacks =
        await this.feedbackRepository.findByApplicationID(applicationID);
      if (!Array.isArray(feedbacks) || feedbacks.length === 0) {
        throw new Error('Failed to feedback details ');
      }
      return feedbacks;
    } catch (error) {
      throw { statusCode: 400, message: 'ApplicationId not found' };
    }
  }
  async createFeedback({
    interviewID,
    applicationID,
    roundName,
    roundNumber,
    feedback,
    overallRemarks,
    feedbackStatus,
    createdBy,
  }: FeedbackAttributes) {
    const newFeedback: FeedbackAttributes = {
      interviewID,
      applicationID,
      roundName,
      roundNumber,
      feedback,
      overallRemarks,
      feedbackStatus,
      createdBy,
    };

    const feedbackData = await this.feedbackRepository.create(newFeedback);
    let updatedApplicationStatus = '';
    const applicationDetails = await this.applicationRepository.readById(
      applicationID as any,
    );
    if (roundNumber === undefined) {
      if (feedbackData.feedbackStatus === 'APPROVED') {
        updatedApplicationStatus = applicationStatus.OFFERED;
      } else {
        updatedApplicationStatus = applicationStatus.OFFER_DECLINED;
      }
    } else {
      if (feedbackData.feedbackStatus === 'APPROVED') {
        updatedApplicationStatus = `IIP${roundNumber}APPROVE`;
      } else if (feedbackData.feedbackStatus === 'REJECTED') {
        updatedApplicationStatus = applicationStatus.REJECT;
      }
    }
    if (updatedApplicationStatus) {
      await this.applicationRepository.updateStatus(
        applicationID as any,
        updatedApplicationStatus,
        applicationDetails?.applicationStatus as any,
        createdBy as any,
      );
    }
    return feedbackData;
  }
  public readFeedbackByInterviewId(
    interviewID: number,
  ): Promise<FeedbackAttributes | undefined> {
    return this.repository.readFeedbackByInterviewId(interviewID);
  }
  async getInterviewDetails(interviewID: string): Promise<any> {
    try {
      const interviewDetails = await this.repository.readById(interviewID);
      if (!interviewDetails) {
        throw { statusCode: 400, message: 'interviewID not found' };
      }
      const feedbackDetails = await this.readFeedbackByInterviewId(
        Number(interviewDetails.interviewID),
      );
      return { interviewDetails, feedbackDetails };
    } catch (error: any) {
      throw error;
    }
  }
  public readApplicationById(
    id: string,
  ): Promise<InterviewAttributes | undefined> {
    return this.repository.findByApplicationID(id);
  }
  public readInterviewByEmail(
    email: string,
    applicationID: string,
  ): Promise<InterviewAttributes | undefined> {
    return this.repository.findInterviewByEmail(email, applicationID);
  }
  public getFeedbackPending(
    id: string,
  ): Promise<FeedbackAttributes | undefined> {
    return this.repository.getFeedbackPending(id);
  }
  public getInterviewById(
    id: string,
  ): Promise<InterviewAttributes | undefined> {
    return this.repository.getInterviewById(id);
  }
  public updateFeedback(data: FeedbackAttributes) {
    return this.repository.updateFeedback(data);
  }
}

export default InterviewService;
