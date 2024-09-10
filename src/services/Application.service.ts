import { DateOnlyDataType } from 'sequelize';
import { envConfiguration } from '../configs/env.config';
import {
  ApplicationAttributes,
  FilterInterface,
  offerDetailsAttributes,
} from '../database/models/Application.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import { emailTemplateForRecruiter } from '../utils/mailTemplates';
import { sendEmail } from '../utils/sendMail.utils';
import logger from '../logger';
class ApplicationService {
  private repository: ApplicationRepository = new ApplicationRepository();
  private candidateRepository: CandidateRepository = new CandidateRepository();
  private feedbackRepository: FeedbackRepository = new FeedbackRepository();

  // methods
  public createApplication(
    entity: ApplicationAttributes,
  ): Promise<ApplicationAttributes | undefined> {
    return this.repository.create(entity);
  }
  public createApplicationWithTransaction(
    entity: ApplicationAttributes,
    transaction: any,
  ): Promise<ApplicationAttributes | undefined> {
    return this.repository.createWithTransaction(entity, transaction);
  }
  public readApplication(id: string) {
    return this.repository.readById(id);
  }
  public readOneApplication(id: string, role: string, email: string) {
    return this.repository.readApplication(id, role, email);
  }
  public readApplicationByStatusAndFilter(
    status: string,
    page: number,
    pageSize: number,
    condition: FilterInterface,
  ) {
    return this.repository.readByStatus(status, page, pageSize, condition);
  }
  public updateOfferDetails(
    applicationID: number,
    offerDetails: offerDetailsAttributes,
    email: string,
  ) {
    const {
      name,
      designation,
      grade,
      ctc,
      fixedCTC,
      variableCTC,
      joiningBonus,
      joiningBonusClauses,
      stocks,
      manager,
    } = offerDetails;
    return this.repository.updateOfferDetails(
      applicationID,
      {
        name,
        designation,
        grade,
        ctc,
        fixedCTC,
        variableCTC,
        joiningBonus,
        joiningBonusClauses,
        stocks,
        manager,
      },
      email,
    );
  }

  public getOfferDetails(applicationID: number) {
    return this.repository.getOfferDetails(applicationID);
  }

  public updateApplication(id: string, status: string, email: string) {
    return this.repository.updateStatus(id, status, email);
  }
  public updateReasonInScreenReject(
    applicationID: number,
    screenRejectReason: string,
    email: string,
  ) {
    return this.repository.updateReasonInScreenReject(
      applicationID,
      screenRejectReason,
      email,
    );
  }
  public updateReasonInBUReject(
    applicationID: number,
    buRejectReason: string,
    email: string,
  ) {
    return this.repository.updateReasonInBUReject(
      applicationID,
      buRejectReason,
      email,
    );
  }
  public readApplicationByRequisitionIdAndFilter(
    page: number,
    pageSize: number,
    condition: FilterInterface,
    role: string,
    email: string,
  ) {
    return this.repository.readByRequisitionIdAndFilter(
      page,
      pageSize,
      condition,
      role,
      email,
    );
  }
  public readNumberOfApplicationsByRequisitionID(requisitionID: string) {
    return this.repository.readNumberOfApplicationsByRequisitionID(
      requisitionID,
    );
  }
  public async updateStatusToCloseForRemainingApplicant(
    requisitionID: string,
    applicationIDs: number[],
    email: string,
  ) {
    try {
      const data = await this.repository.getAllApplicationsWhichAreNotJoined(
        requisitionID,
        applicationIDs,
      );
      const candidateIDs: Array<number> = data?.map(
        (row: any) => row?.candidateID,
      );
      await this.candidateRepository.updateCandidateStatus({
        candidateIDs,
        email,
      });
      return data;
    } catch (error) {
      throw error;
    }
  }

  public readApplicationsByRequisitionIDAndCandidateID(
    requisitionID: string,
    candidateID: string,
  ) {
    return this.repository.readApplicationsByRequisitionIDAndCandidateID(
      requisitionID,
      candidateID,
    );
  }

  public updateFeedbackWhenApplicantAbsconds(
    feedbackID: number,
    overallRemarks: string,
  ) {
    return this.feedbackRepository.updateFeedbackWhenApplicantAbsconds(
      feedbackID,
      overallRemarks,
    );
  }

  public async updateInterviewRounds(
    applicationID: string,
    newInterviewRoundName: string,
    email: string,
  ) {
    return this.repository.updateInterviewRounds(
      applicationID,
      newInterviewRoundName,
      email,
    );
  }

  public async updateDateOfJoiningInApplicationAndCandidate(
    applicationID: number,
    candidateID: number,
    dateOfJoining: DateOnlyDataType,
    email: string,
  ) {
    const applicationResponse =
      await this.repository.addDateOfJoiningInApplication(
        applicationID,
        dateOfJoining,
        email,
      );
    const candidateResponse =
      await this.candidateRepository.addDateOfJoiningInCandidate(
        candidateID,
        dateOfJoining,
        email,
      );
    if (applicationResponse && candidateResponse) {
      return true;
    }
    return false;
  }

  public async updateScreenedByInApplications(
    applicationID: number,
    email: string,
  ): Promise<ApplicationAttributes> {
    return this.repository.updateScreenedByInApplications(applicationID, email);
  }

  public async sendEmailOnStatusChange(
    recruiterEmail: string,
    candidateID: number,
    applicationID: number,
    name: string,
    requisitionID: number,
    previousState: string,
    currentState: string,
    screenRejectReason?: string,
  ) {
    try {
      // console.log({ recruiterEmail });
      if (envConfiguration.ENVIRONMENT !== 'development') {
        const currentTimestamp = new Date().toLocaleString(undefined, {
          timeZone: 'Asia/Kolkata',
        });
        const emailBody = emailTemplateForRecruiter({
          requisitionID,
          candidateID,
          name,
          applicationID,
          previousState,
          currentState,
          updatedOn: currentTimestamp,
          screenRejectReason,
        });

        const emailSubject = `Status change for application-${applicationID ?? '--'}`;
        if (recruiterEmail) {
          sendEmail(recruiterEmail, emailSubject, emailBody);
        }
      }
    } catch (error) {
      logger.error('Unable to sendEmail on status change', error);
    }
  }
  public async getAllUnscreenedApplications() {
    return JSON.parse(
      JSON.stringify(await this.repository.getAllUnscreenedApplications()),
    );
  }
}

export default ApplicationService;
