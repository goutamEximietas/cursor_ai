import { InterviewRepository } from '../database/repositories/InterviewRepository';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import { InterviewAttributes } from '../database/models/Interview.models';
import {
  FeedbackAttributes,
  feedbackStatusAttributes,
} from '../database/models/Feedback.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import {
  applicationStatus,
  feedbackStatus,
  roles,
  ROUND_REJECT_REGEX,
} from '../utils/constants.utils';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import CandidateService from './Candidate.service';
// import { cancelGoogleMeetEvent } from '../utils/googleMeetFunctions.utils';
// import { oauth2Client } from '../routes/users.routes';
import { Op, Transaction } from 'sequelize';
import { getStatusNumberFromRoundNumber } from '../utils/functions.utils';
import ApplicationService from './Application.service';
// import { feedbackStatus } from '../utils/constants.utils';
// import RequisitionRepository from '../database/repositories/RequisitionRepository';

// export interface IFeedbackUpdate {
//   interviewID: number;
//   applicationID: number;
//   roundName: string;
//   roundNumber: number;
//   feedback: Record<string, any>;
//   overallRemarks: string;
//   feedbackStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
// }
class InterviewService {
  private repository: InterviewRepository = new InterviewRepository();
  private requisitionRepository: RequisitionRepository =
    new RequisitionRepository();
  private feedbackRepository: FeedbackRepository = new FeedbackRepository();
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  private candidateService = new CandidateService();
  private applicationService: ApplicationService = new ApplicationService();

  // methods
  async createInterview(
    {
      requisitionID,
      applicationID,
      roundName,
      roundNumber,
      interviewStartTime,
      interviewEndTime,
      date,
      interviewLink,
      interviewers,
      createdAt,
      createdBy,
      updatedBy,
      googleMeetEventId,
      isVirtualInterview,
    }: InterviewAttributes,
    transaction: any,
  ) {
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
        interviewers,
        createdAt,
        createdBy,
        updatedBy,
        googleMeetEventId,
        isVirtualInterview,
      };

      const application = await this.applicationRepository.readById(
        applicationID as any,
      );
      if (
        application?.applicationStatus === applicationStatus.SCREEN_REJECT ||
        // application?.applicationStatus === applicationStatus.REJECT ||
        application?.applicationStatus === applicationStatus.SCREENING ||
        ROUND_REJECT_REGEX.test(application?.applicationStatus ?? '')
      ) {
        throw {
          statusCode: 400,
          message: 'Interview can not be created',
        };
      }
      const feedbacks = await this.feedbackRepository.findByApplicationID(
        applicationID as any,
      );
      // const interviewRounds = await this.requisitionRepository.readById(
      //   requisitionID as any,
      // );
      const interviewRounds = application?.interviewRounds;
      const totalRounds = interviewRounds?.length;

      // const totalRounds = interviewRounds?.interviewRounds?.length;
      if (roundNumber !== 1 && roundNumber !== undefined) {
        if (
          this.isValidFeedbackRounds(feedbacks as any, roundNumber, totalRounds)
        ) {
          throw {
            statusCode: 400,
            message: 'Invalid roundNumber for scheduling the interview',
          };
        }
      }

      const interview = await this.repository.createWithTransaction(
        newInterview,
        transaction,
      );
      let newApplicationStatus = '';
      if (application?.applicationStatus === applicationStatus.SCREEN_SELECT) {
        newApplicationStatus = `B${getStatusNumberFromRoundNumber(roundNumber as number, 'SCHEDULED')}.L${roundNumber}-SCHEDULED`;
      } else {
        newApplicationStatus = `B${getStatusNumberFromRoundNumber(roundNumber as number, 'SCHEDULED')}.L${roundNumber}-SCHEDULED`;
      }
      if (newApplicationStatus) {
        await this.applicationRepository.updateStatusWithTransaction(
          applicationID as any,
          newApplicationStatus,
          updatedBy as any,
          transaction,
        );
        const updatedCurrentApplication =
          await this.candidateService.updateCurrentApplicationStatusOfCandidate(
            application?.candidateID as number,
            newApplicationStatus,
            createdBy as string,
            transaction,
          );
        // console.log({updatedCurrentApplication})
        if (!updatedCurrentApplication) {
          throw Error(
            'Unable to update current application status of candidate',
          );
        }
      }
      return interview;
    } catch (error) {
      throw error;
    }
  }
  async updateInterview(
    {
      requisitionID,
      applicationID,
      roundName,
      interviewID,
      roundNumber,
      interviewStartTime,
      interviewEndTime,
      date,
      interviewLink,
      interviewers,
      isVirtualInterview,
      createdAt,
      createdBy,
      updatedBy,
      googleMeetEventId,
    }: InterviewAttributes,
    transaction: any,
  ): Promise<any> {
    try {
      const updatedInterview: InterviewAttributes = {
        requisitionID,
        applicationID,
        roundName,
        roundNumber,
        interviewStartTime,
        interviewEndTime,
        date,
        interviewID,
        interviewLink,
        interviewers,
        isVirtualInterview,
        createdAt,
        createdBy,
        updatedBy,
        googleMeetEventId,
      };
      const response = await this.repository.updateById(
        interviewID,
        updatedInterview,
        transaction,
      );
      return response;
    } catch (error) {
      throw error;
    }
  }
  async getInterviewsForPanelist(
    panelistEmail: string,
    role: string, // Add the role parameter
    page: number,
    pageSize: number,
    filter: Record<string, any> = {},
    searchQuery: any,
  ): Promise<any> {
    try {
      const startIndex = page * pageSize;
      const endIndex = startIndex + pageSize;

      let whereForInterview: Record<string, any> = {};

      whereForInterview.isInterviewValid = true; //panelist should see all the active interviews only

      if (filter.isVirtualInterview !== undefined) {
        whereForInterview.isVirtualInterview = filter.isVirtualInterview;
      }

      let panelistInterviews;
      if (role === roles.ADMIN) {
        // Fetch all interviews if the user is an admin
        panelistInterviews =
          await this.repository.getAllInterviews(whereForInterview);
      } else {
        // Fetch interviews for the specific panelist
        if (filter.isVirtualInterview !== undefined) {
          panelistInterviews =
            await this.repository.readByPanelistEmailWithWhereClause(
              panelistEmail,
              whereForInterview,
            );
        } else {
          panelistInterviews =
            await this.repository.readByPanelistEmail(panelistEmail);
        }
      }

      if (!panelistInterviews || panelistInterviews.length === 0) {
        return [];
      }

      let whereForApplicant: Record<string, any> = {};
      if (searchQuery) {
        whereForApplicant = {
          name: { [Op.iLike]: `%${searchQuery}%` },
        };
      }

      const paginatedInterviews = [];
      for (const interview of panelistInterviews) {
        const applicantDetails =
          await this.applicationRepository.getApplicantDetailsByIdWithWhereClause(
            interview.applicationID,
            whereForApplicant,
          );

        let feedbacks;
        if (filter.feedbackStatus !== undefined) {
          feedbacks =
            await this.feedbackRepository.findByInterviewIdWithWhereClause(
              interview.interviewID,
              { feedbackStatus: filter.feedbackStatus },
            );
        } else {
          feedbacks = await this.feedbackRepository.findByInterviewId(
            interview.interviewID,
          );
        }

        if (feedbacks && applicantDetails) {
          const feedbackStatus = feedbacks.feedbackStatus;
          const feedbackUpdatedBy = feedbacks?.updatedBy ?? '';
          paginatedInterviews.push({
            ...JSON.parse(JSON.stringify(interview)),
            ...applicantDetails,
            feedbackStatus,
            feedbackUpdatedBy,
          });
        }
      }

      const numberOfInterviews = paginatedInterviews.length;
      const paginatedResult = paginatedInterviews.slice(startIndex, endIndex);
      return { data: paginatedResult, numberOfInterviews };
    } catch (error) {
      throw new Error('Failed to fetch interview details: ');
    }
  }
  async validatePaginationParameters(
    page: number,
    pageSize: number,
  ): Promise<void> {
    try {
      if (isNaN(page) || isNaN(pageSize) || page <= 0 || pageSize <= 0) {
        throw {
          statusCode: 400,
          message: 'Invalid pagination parameters',
        };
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
  async updateFeedback(
    {
      interviewID,
      applicationID,
      roundName,
      roundNumber,
      feedback,
      overallRemarks,
      feedbackStatus,
      createdBy,
      feedbackID,
      updatedBy,
    }: FeedbackAttributes,
    role: string,
  ) {
    try {
      const newFeedback: FeedbackAttributes = {
        interviewID,
        applicationID,
        roundName,
        roundNumber,
        feedback,
        overallRemarks,
        feedbackStatus,
        createdBy,
        updatedBy,
      };
      const feedbackData = { ...newFeedback };
      let updatedApplicationStatus = '';
      const application = await this.applicationRepository.readById(
        applicationID as any,
      );
      if (application === undefined) {
        throw { statusCode: 400, message: 'Application not found' };
      }
      // const requisitionId = application?.requisitionID;
      // const interviewRounds = await this.requisitionRepository.readById(
      //   requisitionId as any,
      // );

      if (
        [applicationStatus.TECHNICAL_HOLD, applicationStatus.MOVED].includes(
          application.applicationStatus,
        )
      ) {
        {
          throw {
            statusCode: 500,
            message:
              'unable to update feedback.Application is in technical Hold',
          };
        }
      }
      const interviewDetails = await this.repository.getInterviewById(
        interviewID as any,
      );
      const feedbackDetails =
        await this.feedbackRepository.readById(feedbackID);
      if (
        feedbackDetails?.feedbackStatus !== feedbackStatusAttributes?.PENDING
      ) {
        throw {
          statusCode: 500,
          message: 'Feedback is already submitted',
        };
      }
      if (!feedbackDetails.isFeedbackValid) {
        throw {
          statusCode: 500,
          message: 'Unable to update feedback as feedback is inactive',
        };
      }
      const panelists = interviewDetails?.interviewers ?? [];
      if (role !== roles.ADMIN) {
        if (!panelists.includes(updatedBy as any)) {
          throw {
            statusCode: 400,
            message: 'Unauthorized to give feedback',
          };
        }
      }
      const interviewRounds = application?.interviewRounds;
      const totalRounds = interviewRounds?.length;
      // const totalRounds = interviewRounds?.interviewRounds?.length;
      if (feedbackData.feedbackStatus === 'APPROVED') {
        updatedApplicationStatus = `B${getStatusNumberFromRoundNumber(roundNumber as number, 'SELECT')}.L${roundNumber}-SELECT`;
      } else if (feedbackData.feedbackStatus === 'REJECTED') {
        updatedApplicationStatus = `B${getStatusNumberFromRoundNumber(roundNumber as number, 'REJECT')}.L${roundNumber}-REJECT`;
      }

      if (updatedApplicationStatus) {
        // if (updatedApplicationStatus === applicationStatus.REJECT) {
        if (ROUND_REJECT_REGEX.test(updatedApplicationStatus)) {
          const email = updatedBy;
          await this.candidateService.updateRequisitionStatusOfCandidateAsPending(
            application.candidateID,
            email as string,
          );
        }
        await this.applicationRepository.updateStatus(
          applicationID as any,
          updatedApplicationStatus,
          createdBy as any,
        );
        const updatedCurrentApplication =
          await this.candidateService.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
            application.candidateID,
            updatedApplicationStatus,
            createdBy as string,
          );
        // console.log({updatedCurrentApplication})
        if (!updatedCurrentApplication) {
          throw Error(
            'Unable to update current application status of candidate',
          );
        }
      }
      const updateFeedbackResponse = await this.feedbackRepository.updateById(
        feedbackID,
        newFeedback,
      );
      if (updateFeedbackResponse) {
        this.applicationService.sendEmailOnStatusChange(
          application.owner as string,
          application.candidateID,
          application.applicationID,
          application.name,
          application.requisitionID,
          application.applicationStatus,
          updatedApplicationStatus,
        );
      }
      return updateFeedbackResponse;
    } catch (err) {
      throw err;
    }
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
        throw {
          statusCode: 500,
          message: 'interviewID not found',
          code: 'IS-RFBID-1',
        };
      }
      if (!interviewDetails.isInterviewValid) {
        throw {
          statusCode: 500,
          message: 'Interview is inactive',
          code: 'IS-RFBID-2',
        };
      }
      const feedbackDetails = await this.readFeedbackByInterviewId(
        Number(interviewDetails.interviewID),
      );
      return {
        interviewDetails,
        feedbackDetails,
        feedbackUpdatedBy: feedbackDetails?.updatedBy ?? '',
      };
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
  private isValidFeedbackRounds(
    feedbacks: FeedbackAttributes[] | undefined,
    currentRoundNumber: number | undefined,
    totalRounds: number | undefined,
  ): boolean {
    if (!feedbacks || feedbacks.length === 0) {
      return true;
    }
    if (currentRoundNumber! > totalRounds!) {
      return true;
    }
    const sortedFeedbacks = feedbacks.sort(
      (a, b) => (a.roundNumber || 0) - (b.roundNumber || 0),
    );
    const lastFeedback = sortedFeedbacks[sortedFeedbacks.length - 1];
    const lastRoundNumber = lastFeedback?.roundNumber;
    let result = false;
    const feedbackStatus = this.getFeedbackStatusForLastRound(
      feedbacks,
      lastRoundNumber,
    );
    if (feedbackStatus === 'PENDING') {
      result = true;
    }
    return result;
  }
  private getFeedbackStatusForLastRound(
    feedbacks: FeedbackAttributes[] | undefined,
    lastRoundNumber: number | undefined,
  ): string | undefined {
    if (!feedbacks || feedbacks.length === 0 || lastRoundNumber === undefined) {
      return undefined;
    }

    const lastRoundFeedback = feedbacks.find(
      (feedback) => feedback.roundNumber === lastRoundNumber,
    );
    const lastStatus = lastRoundFeedback?.feedbackStatus;
    return lastStatus;
  }

  public getInterviewById(
    id: string,
  ): Promise<InterviewAttributes | undefined> {
    return this.repository.getInterviewById(id);
  }
  public getFeedbackForApplicationId(applicationID: number) {
    return this.repository.getAllFeedback(applicationID);
  }
  async getAllFeedbacksForApplication(applicationID: string): Promise<any> {
    try {
      const feedbacks =
        await this.feedbackRepository.findByApplicationID(applicationID);
      return feedbacks;
    } catch (error) {
      throw { statusCode: 400, message: 'ApplicationID not found' };
    }
  }
  public async cancelInterview(
    requisitionID: any,
    email: string,
    transaction: Transaction,
  ): Promise<any> {
    try {
      const allInterviews: any =
        await this.repository.getAllInterviewForRequisitionID(requisitionID);
      if (Array.isArray(allInterviews) || allInterviews.length !== 0) {
        for (const interview of allInterviews) {
          const meetId = interview.googleMeetEventId;
          const interviewID = interview.interviewID;
          const feedback =
            await this.feedbackRepository.findByInterviewId(interviewID);
          const feedbackStatus = feedback.feedbackStatus;
          if (feedbackStatus === 'PENDING') {
            // if (meetId) {
            //   const cancelMeetEvent = await cancelGoogleMeetEvent(
            //     oauth2Client,
            //     meetId,
            //   );
            //   // if(!cancelMeetEvent) {
            //   //   throw { statusCode: 400, message: 'Error while cancelling the googleMeet event' };
            //   // }
            // }
            const cancelInterview = await this.repository.deleteById(
              interviewID,
              email,
              transaction,
            );
            // if(cancelInterview === 0) {
            //   throw { statusCode: 400, message: 'Error while deleting Interview'}
            // }
          }
        }
      }
      return true;
    } catch (error) {
      throw { statusCode: 400, message: 'Unable to delete Interview' };
    }
  }

  public async cancelPendingInterviewOfApplication(
    applicationID: number,
    email: string,
  ): Promise<boolean> {
    try {
      const allInterviews: any =
        await this.repository.getAllInterviewForApplicationID(applicationID);
      if (Array.isArray(allInterviews) || allInterviews.length !== 0) {
        for (const interview of allInterviews) {
          const interviewID = interview.interviewID;
          const feedback = JSON.parse(
            JSON.stringify(
              await this.feedbackRepository.findByInterviewId(interviewID),
            ),
          );
          const feedbackStatus = feedback.feedbackStatus;
          if (feedbackStatus === feedbackStatusAttributes.PENDING) {
            const cancelInterview =
              await this.repository.deleteByIdWithoutTransaction(
                interviewID,
                email,
              );
          }
        }
      }
      return true;
    } catch (error) {
      throw { statusCode: 400, message: 'Unable to delete Interview' };
    }
  }

  public async cancelPendingInterviewOfApplicationWithTransaction(
    applicationID: number,
    email: string,
    transaction: Transaction,
  ): Promise<boolean> {
    try {
      const allInterviews: any =
        await this.repository.getAllInterviewForApplicationIDWithTransaction(
          applicationID,
          transaction,
        );
      if (Array.isArray(allInterviews) || allInterviews.length !== 0) {
        for (const interview of allInterviews) {
          const interviewID = interview.interviewID;
          const feedback = JSON.parse(
            JSON.stringify(
              await this.feedbackRepository.findByInterviewIdWithTransaction(
                interviewID,
                transaction,
              ),
            ),
          );
          const feedbackStatus = feedback.feedbackStatus;
          if (feedbackStatus === feedbackStatusAttributes.PENDING) {
            const cancelInterview = await this.repository.deleteById(
              interviewID,
              email,
              transaction,
            );
          }
        }
      }
      return true;
    } catch (error) {
      throw { statusCode: 400, message: 'Unable to delete Interview' };
    }
  }

  public async cancelInterviewWithoutTransaction(
    requisitionID: any,
    email: string,
  ): Promise<any> {
    try {
      const allInterviews: any =
        await this.repository.getAllInterviewForRequisitionID(requisitionID);
      if (Array.isArray(allInterviews) || allInterviews.length !== 0) {
        for (const interview of allInterviews) {
          const meetId = interview.googleMeetEventId;
          const interviewID = interview.interviewID;
          const feedback =
            await this.feedbackRepository.findByInterviewId(interviewID);
          const feedbackStatus = feedback.feedbackStatus;
          if (feedbackStatus === 'PENDING') {
            // if (meetId) {
            //   const cancelMeetEvent = await cancelGoogleMeetEvent(
            //     oauth2Client,
            //     meetId,
            //   );
            //   // if(!cancelMeetEvent) {
            //   //   throw { statusCode: 400, message: 'Error while cancelling the googleMeet event' };
            //   // }
            // }
            const cancelInterview =
              await this.repository.deleteByIdWithoutTransaction(
                interviewID,
                email,
              );
            // if(cancelInterview === 0) {
            //   throw { statusCode: 400, message: 'Error while deleting Interview'}
            // }
          }
        }
      }
      return true;
    } catch (error) {
      throw { statusCode: 400, message: 'Unable to delete Interview' };
    }
  }
  public async getHrRecruiterDetails(email: string): Promise<any> {
    try {
      const recruiterDetails =
        await this.repository.getDetailsOfHrRecruiter(email);
      return recruiterDetails;
    } catch (error) {
      throw {
        statusCode: 400,
        message: 'Unable to fetch recruiter details',
      };
    }
  }
  public async getAllPendingFeedbacks() {
    return JSON.parse(
      JSON.stringify(await this.repository.getAllPendingFeedbacks()),
    );
  }
}

export default InterviewService;
