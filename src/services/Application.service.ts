import { DateOnlyDataType, Transaction, where } from 'sequelize';
import { envConfiguration } from '../configs/env.config';
import { Op } from 'sequelize';
import {
  ApplicationAttributes,
  FilterInterface,
  IOfferStatusMessage,
  offerDetailsAttributes,
} from '../database/models/Application.models';
import { ICandidates } from '../database/models/Candidates.models';
import { InterviewAttributes } from '../database/models/Interview.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import { InterviewRepository } from '../database/repositories/InterviewRepository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import logger from '../logger';
import {
  APPLICANT_ABSCONDED,
  applicationStatus,
  AUTOMATICALLY_SUBMITTED,
  candidateStatus as CANDIDATE_STATUS,
  candidateStatus,
  feedbackStatus,
  requisitionStatus,
  roles,
  ROUND_REJECT_REGEX,
  ROUND_SCHEDULED_REGEX,
  UPDATED_OFFER_VERIFICATION_SUBJECT,
  VLSI_VERTICALS,
} from '../utils/constants.utils';
import { getStatusNumberFromRoundNumber } from '../utils/functions.utils';
import {
  emailTemplateForRecruiter,
  getTemplateForBUOfferApproval,
  emailTemplateForRecruiterForScreenSelect,
  getTemplateForTaHeadOfferApproval,
} from '../utils/mailTemplates';
import { sendEmail } from '../utils/sendMail.utils';
import CandidateService from './Candidate.service';
import { IBusinessUnit } from 'database/models/BusinessUnit.models';
import UserService from './User.service';
import { globalDetails } from '../utils/globalDetails.utils';
class ApplicationService {
  private repository: ApplicationRepository = new ApplicationRepository();
  private candidateRepository: CandidateRepository = new CandidateRepository();
  private feedbackRepository: FeedbackRepository = new FeedbackRepository();
  private requisitionRepository: RequisitionRepository =
    new RequisitionRepository();
  private candidateService: CandidateService = new CandidateService();
  private interviewRepository: InterviewRepository = new InterviewRepository();
  private userService = new UserService();
  // methods
  public createApplication(
    entity: ApplicationAttributes,
  ): Promise<ApplicationAttributes | undefined> {
    return this.repository.create(entity);
  }
  public createApplicationWithTransaction(
    entity: Partial<ApplicationAttributes>,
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
      remarks,
      buRemarks = null,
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
        remarks,
        buRemarks,
      },
      email,
    );
  }

  public getOfferDetails(applicationID: number) {
    return this.repository.getOfferDetails(applicationID);
  }
  public getOfferForApplication(applicationID: number) {
    return this.repository.getOfferForApplication(applicationID);
  }
  public updateApplication(id: string, status: string, email: string) {
    return this.repository.updateStatus(id, status, email);
  }
  public updateOfferStatusToOne(applicationID: string, email: string) {
    return this.repository.updateOfferStatusToOne(applicationID, email);
  }
  public updateOfferStatusToNull(applicationID: string, email: string) {
    return this.repository.updateOfferStatusToNull(applicationID, email);
  }
  public updateApplicationForAbscondState(
    id: string | number,
    abscondReason: string,
    status: string,
    email: string,
  ) {
    return this.repository.updateReasonInAbscond({
      applicationID: id as number,
      status,
      email,
      abscondReason,
    });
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
  public updateReasonInScreenSelect(
    applicationID: number,
    screenSelectReason: string,
    email: string,
  ) {
    return this.repository.updateReasonInScreenSelect(
      applicationID,
      screenSelectReason,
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
  public updateReasonInTaReject(
    applicationID: number,
    taRejectReason: string,
    email: string,
  ) {
    return this.repository.updateReasonInTaReject(
      applicationID,
      taRejectReason,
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

  public readNumberOfApplicationsByRequisitionIDandFilters(
    requisitionID: string,
    filters: any,
    role: string,
    email: string,
    // page: number,
    // pageSize: number,
  ) {
    return this.repository.readNumberOfApplicationsByRequisitionIDandFilters(
      requisitionID,
      filters,
      role,
      email,
      // page,
      // pageSize,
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
      // const applicationIDsWhichAreNotJoined = data.map(
      //   (row: any) => row.applicationID,
      // );

      await this.candidateRepository.updateCandidateStatus({
        candidateIDs,
        email,
      });
      await this.bulkUpdateDateOfJoiningInCandidate(candidateIDs, null, email);
      await this.bulkUpdateJoiningLocationInCandidate(
        candidateIDs,
        null,
        email,
      );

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
  public readApplicationsByRequisitionIDAndCandidateIDWithTransaction(
    requisitionID: number,
    candidateID: number,
    transaction: Transaction,
  ) {
    return this.repository.readApplicationsByRequisitionIDAndCandidateIdWithTransaction(
      requisitionID,
      candidateID,
      transaction,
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
    dateOfJoining: DateOnlyDataType | null,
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
  public async updateJoiningLocationInCandidateAndApplication(
    applicationID: number,
    candidateID: number,
    joiningLocation: string | null,
    email: string,
  ) {
    const applicationResponse =
      await this.repository.addJoiningLocationInApplication(
        applicationID,
        joiningLocation,
        email,
      );
    const candidateResponse =
      await this.candidateRepository.addJoiningLocationInCandidate(
        candidateID,
        joiningLocation,
        email,
      );
    if (applicationResponse && candidateResponse) {
      return true;
    }
    return false;
  }

  public async updateDateOfJoiningInCandidate(
    candidateID: number,
    dateOfJoining: DateOnlyDataType | null,
    email: string,
  ) {
    const candidateResponse =
      await this.candidateRepository.addDateOfJoiningInCandidate(
        candidateID,
        dateOfJoining,
        email,
      );
    if (candidateResponse) {
      return true;
    }
    return false;
  }
  public async updateJoiningLocationInCandidate(
    candidateID: number,
    joiningLocation: string | null,
    email: string,
  ) {
    const candidateResponse =
      await this.candidateRepository.addJoiningLocationInCandidate(
        candidateID,
        joiningLocation,
        email,
      );
    if (candidateResponse) {
      return true;
    }
    return false;
  }

  public async updatePreviousStatusOfApplication(
    applicationID: number,
    previousStatus: string | null,
    email: string,
  ) {
    const candidateResponse =
      await this.repository.updatePreviousStatusOfApplication(
        applicationID,
        previousStatus,
        email,
      );
    if (candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateDateOfJoiningInApplicationAndCandidate(
    applicationIDs: number[],
    candidateIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
  ) {
    const applicationResponse =
      await this.repository.bulkAddDateOfJoiningInApplication(
        applicationIDs,
        dateOfJoining,
        email,
      );
    const candidateResponse =
      await this.candidateRepository.bulkAddDateOfJoiningInCandidate(
        candidateIDs,
        dateOfJoining,
        email,
      );
    if (applicationResponse && candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateDateOfJoiningInCandidate(
    candidateIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
  ) {
    const candidateResponse =
      await this.candidateRepository.bulkAddDateOfJoiningInCandidate(
        candidateIDs,
        dateOfJoining,
        email,
      );
    if (candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateJoiningLocationInApplicationAndCandidate(
    applicationIDs: number[],
    candidateIDs: number[],
    joiningLocation: string | null,
    email: string,
  ) {
    const applicationResponse =
      await this.repository.bulkAddJoiningLocationInApplication(
        applicationIDs,
        joiningLocation,
        email,
      );
    const candidateResponse =
      await this.candidateRepository.bulkAddJoiningLocationInCandidate(
        candidateIDs,
        joiningLocation,
        email,
      );
    if (applicationResponse && candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateJoiningLocationInCandidate(
    candidateIDs: number[],
    joiningLocation: string | null,
    email: string,
  ) {
    const candidateResponse =
      await this.candidateRepository.bulkAddJoiningLocationInCandidate(
        candidateIDs,
        joiningLocation,
        email,
      );
    if (candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateDateOfJoiningInApplicationAndCandidateWithTransaction(
    applicationIDs: number[],
    candidateIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
    transaction: Transaction,
  ) {
    const applicationResponse =
      await this.repository.bulkAddDateOfJoiningInApplicationWithTransaction(
        applicationIDs,
        dateOfJoining,
        email,
        transaction,
      );
    const candidateResponse =
      await this.candidateRepository.bulkAddDateOfJoiningInCandidateWithTransaction(
        candidateIDs,
        dateOfJoining,
        email,
        transaction,
      );
    if (applicationResponse && candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateDateOfJoiningInCandidateWithTransaction(
    candidateIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
    transaction: Transaction,
  ) {
    const candidateResponse =
      await this.candidateRepository.bulkAddDateOfJoiningInCandidateWithTransaction(
        candidateIDs,
        dateOfJoining,
        email,
        transaction,
      );
    if (candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateJoiningLocationInApplicationAndCandidateWithTransaction(
    applicationIDs: number[],
    candidateIDs: number[],
    joiningLocation: string | null,
    email: string,
    transaction: Transaction,
  ) {
    const applicationResponse =
      await this.repository.bulkAddJoiningLocationInApplicationWithTransaction(
        applicationIDs,
        joiningLocation,
        email,
        transaction,
      );
    const candidateResponse =
      await this.candidateRepository.bulkAddJoiningLocationInCandidateWithTransaction(
        candidateIDs,
        joiningLocation,
        email,
        transaction,
      );
    if (applicationResponse && candidateResponse) {
      return true;
    }
    return false;
  }
  public async bulkUpdateJoiningLocationInCandidateWithTransaction(
    candidateIDs: number[],
    joiningLocation: string | null,
    email: string,
    transaction: Transaction,
  ) {
    const candidateResponse =
      await this.candidateRepository.bulkAddJoiningLocationInCandidateWithTransaction(
        candidateIDs,
        joiningLocation,
        email,
        transaction,
      );
    if (candidateResponse) {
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
      if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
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
  public async sendEmailOnStatusChangeForScreenSelect(
    recruiterEmail: string,
    candidateID: number,
    applicationID: number,
    name: string,
    requisitionID: number,
    previousState: string,
    currentState: string,
    screenSelectReason?: string,
  ) {
    try {
      if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
        const currentTimestamp = new Date().toLocaleString(undefined, {
          timeZone: 'Asia/Kolkata',
        });
        const emailBody = emailTemplateForRecruiterForScreenSelect({
          requisitionID,
          candidateID,
          name,
          applicationID,
          previousState,
          currentState,
          updatedOn: currentTimestamp,
          screenSelectReason,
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
  public async revertApplicationToScreening(
    applicationID: number,
    emailOfRequestedUser: string,
    roleOfRequestedUser: string,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails) {
        throw new Error(`Application with this id doesn't exist`);
      }
      if (applicationDetails.isTechnicalHold) {
        throw new Error('Application is in technical hold');
      }
      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          applicationDetails.requisitionID,
          transaction,
        );
      if (!requisitionDetails) {
        throw new Error(`Requisition with this id doesn't exist`);
      }
      const businessUnit = requisitionDetails.businessUnit ?? '';
      const buOwnerDetails =
        await this.requisitionRepository.getEmailAndNameOfBU(businessUnit);
      let updatedApplication = null;
      if (
        requisitionDetails.screeners?.includes(emailOfRequestedUser) ||
        requisitionDetails.hiringManager === emailOfRequestedUser ||
        roleOfRequestedUser === roles.ADMIN ||
        buOwnerDetails.email.includes(emailOfRequestedUser)
      ) {
        if (
          applicationDetails.applicationStatus ===
          applicationStatus.SCREEN_REJECT
        ) {
          //remove reject reason
          //update applications status and candidate status to screening
          this.repository.updateStatusWithTransaction(
            applicationID as unknown as string,
            applicationStatus.SCREENING,
            emailOfRequestedUser,
            transaction,
          );
          this.candidateService.updateCurrentApplicationStatusOfCandidate(
            applicationDetails.candidateID,
            applicationStatus.SCREENING,
            emailOfRequestedUser,
            transaction,
          );

          //update screenRejectReason to null

          updatedApplication =
            this.repository.updateReasonInScreenRejectToNullWithTransaction(
              applicationID,
              emailOfRequestedUser,
              transaction,
            );
          this.candidateRepository.updateSingleCandidateStatusWithTransaction(
            applicationDetails.candidateID,
            emailOfRequestedUser,
            transaction,
          );
        } else if (
          applicationDetails.applicationStatus ===
          applicationStatus.SCREEN_SELECT
        ) {
          //update application status to screening and candidate status to screening
          this.repository.updateStatusWithTransaction(
            applicationID as unknown as string,
            applicationStatus.SCREENING,
            emailOfRequestedUser,
            transaction,
          );
          this.candidateService.updateCurrentApplicationStatusOfCandidate(
            applicationDetails.candidateID,
            applicationStatus.SCREENING,
            emailOfRequestedUser,
            transaction,
          );
          //update screen_select reason to null

          updatedApplication =
            this.repository.updateReasonInScreenSelectToNullWithTransaction(
              applicationID,
              emailOfRequestedUser,
              transaction,
            );
        } else {
          throw new Error('Cannot update the applicationStatus in this state');
        }
      } else {
        throw new Error(`Unauthorized access`);
      }
      return updatedApplication;
    } catch (error) {
      throw error;
    }
  }

  public async moveApplicationToDifferentRequisition(
    applicationID: number,
    requisitionID: number,
    transaction: Transaction,
    role: string,
    email: string,
  ) {
    try {
      const applicationDetails = await this.repository.readByIdWithTransaction(
        applicationID,
        transaction,
      );

      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          requisitionID,
          transaction,
        );
      if (!applicationDetails || !requisitionDetails) {
        throw {
          statusCode: 500,
          message: 'Unable to get application details or requisition details',
        };
      }
      if (applicationDetails.applicationStatus === applicationStatus.JOINED) {
        throw {
          statusCode: 500,
          message: 'Applicant is already joined in a requisition',
        };
      }
      if (applicationDetails.applicationStatus === applicationStatus.MOVED) {
        throw {
          statusCode: 500,
          message: 'Application has already moved to requisition',
        };
      }
      if (applicationDetails.isTechnicalHold) {
        throw {
          statusCode: 500,
          message: 'Application is in technical hold',
        };
      }
      const checkForScreeningQuestionnaire =
        await this.checkForScreeningQuestionnaire(applicationID, transaction);

      const candidateID = applicationDetails?.candidateID;
      //check for candidate status
      const candidateDetails: ICandidates = JSON.parse(
        JSON.stringify(
          await this.candidateRepository.readByIdWithTransaction(
            candidateID as number,
            transaction,
          ),
        ),
      );

      if (candidateDetails.candidateStatus === CANDIDATE_STATUS.PENDING) {
        throw {
          statusCode: 500,
          message: 'Candidate is not assigned/application is in end state',
        };
      }
      const duplicateApplication =
        await this.readApplicationsByRequisitionIDAndCandidateIDWithTransaction(
          requisitionID,
          candidateID as number,
          transaction,
        );
      if (duplicateApplication.length !== 0) {
        throw {
          statusCode: 500,
          message: 'This candidate is already present in this requisition',
        };
      }
      if (
        ![requisitionStatus.ACTIVE].includes(
          requisitionDetails?.requisitionStatus as string,
        )
      ) {
        throw {
          statusCode: 500,
          message: 'Can not add candidate to inactive requisition',
        };
      }
      const currentRequisitionOfApplicant = applicationDetails?.requisitionID;

      const currentRequisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          currentRequisitionOfApplicant,
          transaction,
        );

      if (!currentRequisitionDetails) {
        throw {
          statusCode: 500,
          message: 'Unable to read the current requisition of applicant',
        };
      }
      if (
        currentRequisitionDetails.requisitionStatus !== requisitionStatus.ACTIVE
      ) {
        throw {
          statusCode: 500,
          message: 'Current requisition is in an end state',
        };
      }
      if (
        requisitionDetails.businessUnit !==
        currentRequisitionDetails.businessUnit
      ) {
        throw {
          statusCode: 500,
          message: 'BusinessUnit is different in both requisitions',
        };
      }
      //get the manager of the applicationOwner
      const applicationOwner = applicationDetails?.owner ?? '';
      const managerEmail =
        await this.userService.findManagerOfUser(applicationOwner);

      if (
        role === roles.HR_RECRUITER &&
        ![applicationOwner, managerEmail].includes(email)
      ) {
        throw {
          statusCode: 403,
          message: 'HR recruiter is not the owner of the application',
        };
      }
      if (
        !(
          //TODO check for bu ta head business unit currently it is working in UI as check has been added there
          (
            [roles.ADMIN, roles.HEAD_HR, roles.BU_TA_HEAD].includes(role) ||
            (role === roles.HR_RECRUITER &&
              [
                ...(requisitionDetails?.hrRecruiters ?? []),
                managerEmail,
              ].includes(email) && //new requisition to move the candidate
              [
                ...(currentRequisitionDetails?.hrRecruiters ?? []),
                managerEmail,
              ].includes(email))
          ) //old requisition
        )
      ) {
        throw {
          statusCode: 403,
          message: 'HR recruiter is not assigned in both requisitions',
        };
      }

      const interviewRoundsOfApplicant =
        applicationDetails?.interviewRounds ?? [];
      const interviewRoundsOfRequisition =
        requisitionDetails?.interviewRounds ?? [];

      const allRoundsOfApplication = [...interviewRoundsOfApplicant];
      let interviewRoundsOfNewApplication: string[] = []; //to add it in new application
      let additionalInterviewRoundsOfNewApplication: string[] = []; //to add it in new application

      if (allRoundsOfApplication.length > interviewRoundsOfRequisition.length) {
        const numberOfAdditionalRounds =
          allRoundsOfApplication.length - interviewRoundsOfRequisition.length;
        interviewRoundsOfNewApplication = allRoundsOfApplication;
        additionalInterviewRoundsOfNewApplication =
          allRoundsOfApplication.slice(-numberOfAdditionalRounds);
      } else {
        interviewRoundsOfNewApplication = allRoundsOfApplication;
      }

      const newRequisitionsOfCandidate = Array.from(
        new Set([...(candidateDetails?.requisitions ?? []), requisitionID]),
      ); //to update in the candidate
      //create a new application
      const newApplication: Partial<ApplicationAttributes> = {
        requisitionID: requisitionID,
        interviewRounds: interviewRoundsOfNewApplication,
        additionalInterviewRounds: additionalInterviewRoundsOfNewApplication,
        candidateID: candidateID,
        name: applicationDetails.name,
        email: applicationDetails.email,
        phone: applicationDetails.phone,
        currentCTC: applicationDetails.currentCTC,
        expectedCTC: applicationDetails.expectedCTC,
        noticePeriod: applicationDetails.noticePeriod,
        resumeFileKey: applicationDetails.resumeFileKey,
        preferredLocation: applicationDetails.preferredLocation,
        currentLocation: applicationDetails.currentLocation,
        skills: applicationDetails.skills,
        experience: applicationDetails.experience,
        isInternalSourcing: applicationDetails.isInternalSourcing,
        applicationStatus: applicationDetails.applicationStatus,
        source: applicationDetails.source,
        createdBy: email,
        updatedBy: email,
        recruiterRemark: applicationDetails.recruiterRemark,
        countryCode: applicationDetails.countryCode,
        relevantExperience: applicationDetails.relevantExperience,
        referredBy: applicationDetails.referredBy,
        movedFrom: applicationDetails.requisitionID,
        currentCompany: applicationDetails.currentCompany,
        dateOfJoining: applicationDetails.dateOfJoining,
        screenRejectReason: applicationDetails.screenRejectReason,
        offerDetails: applicationDetails.offerDetails,
        buRejectReason: applicationDetails.buRejectReason,
        screenedBy: applicationDetails.screenedBy,
        owner: applicationDetails.owner,
        businessUnit: requisitionDetails?.businessUnit ?? null,
        vertical: requisitionDetails?.vertical ?? null,
        screenSelectReason: applicationDetails.screenSelectReason,
        isTechnicalHold: applicationDetails.isTechnicalHold,
        conversationalRecruiterRemark:
          applicationDetails.conversationalRecruiterRemark ?? [],
        offerStatus: applicationDetails.offerStatus ?? null,
        offerStatusMessage: applicationDetails.offerStatusMessage ?? [],
        joiningLocation: applicationDetails.joiningLocation ?? null,
        previousStatus: applicationDetails.previousStatus ?? null,
        otp: applicationDetails?.otp ?? null,
        isQuestionnaireEmailSent:
          applicationDetails?.isQuestionnaireEmailSent ?? false,
        tags: applicationDetails?.tags ?? [],
        taRejectReason: applicationDetails?.taRejectReason ?? null,
        degree: applicationDetails?.degree ?? null,
        specialization: applicationDetails?.specialization ?? null,
      };
      const applicationResponse = await this.createApplicationWithTransaction(
        newApplication,
        transaction,
      );
      const updatedApplicationIdInCandidate =
        await this.candidateService.updateCurrentApplicationIdOfCandidateWithTransaction(
          candidateID,
          (applicationResponse as ApplicationAttributes).applicationID,
          email,
          transaction,
        );
      if (
        checkForScreeningQuestionnaire &&
        [VLSI_VERTICALS.DV].includes(requisitionDetails?.vertical ?? '')
      ) {
        const copyScreeningQuestionnaire =
          await this.repository.createScreeningQuestionnaire(
            (applicationResponse as ApplicationAttributes).applicationID,
            checkForScreeningQuestionnaire,
            transaction,
          );
      }
      const interviewsOfApplicant =
        await this.interviewRepository.findByApplicationIDWithTransaction(
          applicationID,
          transaction,
        );

      const interviewPromises = interviewsOfApplicant.map(async (interview) => {
        const interviewObj: InterviewAttributes = {
          requisitionID,
          applicationID: applicationResponse?.applicationID,
          roundNumber: interview.roundNumber,
          roundName: interview.roundName,
          interviewStartTime: interview.interviewStartTime,
          interviewEndTime: interview.interviewEndTime,
          date: interview.date,
          interviewers: interview.interviewers,
          isVirtualInterview: interview.isVirtualInterview,
          interviewLink: interview.interviewLink,
          isInterviewValid: interview.isInterviewValid,
          createdBy: email,
          updatedBy: email,
        };
        const interviewResponse: InterviewAttributes = JSON.parse(
          JSON.stringify(
            await this.interviewRepository.createWithTransaction(
              interviewObj,
              transaction,
            ),
          ),
        );

        const feedbackOfInterview =
          await this.feedbackRepository.findByInterviewIdWithTransaction(
            interview.interviewID as number,
            transaction,
          );
        const createFeedbackResponse = JSON.parse(
          JSON.stringify(
            await this.feedbackRepository.createWithTransaction(
              {
                interviewID: interviewResponse.interviewID,
                applicationID: applicationResponse?.applicationID,
                roundName: feedbackOfInterview.roundName,
                roundNumber: feedbackOfInterview.roundNumber,
                // feedback: feedbackOfInterview.feedback,
                feedbacks: feedbackOfInterview.feedbacks,
                skillScores: feedbackOfInterview.skillScores,
                overallRemarks: feedbackOfInterview.overallRemarks,
                feedbackStatus: feedbackOfInterview.feedbackStatus,
                isFeedbackValid: feedbackOfInterview.isFeedbackValid,
                createdBy: email,
                updatedBy: email,
                submittedBy: feedbackOfInterview.submittedBy,
              },
              transaction,
            ),
          ),
        );
        return { createFeedbackResponse, interviewResponse };
      });
      const response = await Promise.all(interviewPromises);
      const feedbackIDs = response.map(
        (item) => item.createFeedbackResponse.feedbackID,
      );
      const interviewIDs = response.map(
        (item) => item.interviewResponse.interviewID,
      );

      //update the current application in which the candidate is present

      const applicationUpdateResponse =
        await this.repository.updateApplicationStatusWithTransaction(
          applicationID,
          applicationStatus.MOVED,
          email,
          transaction,
        );
      if (!applicationUpdateResponse) {
        throw {
          statusCode: 500,
          message: 'Unable to update application status',
        };
      }
      const updateMoveLogs = await this.repository.updateMovedTo(
        applicationID,
        email,
        requisitionID,
        transaction,
      );
      if (!updateMoveLogs) {
        throw {
          statusCode: 500,
          message: 'Unable to update move status',
        };
      }
      //update requisitions in candidate
      const candidateUpdateResponse =
        await this.candidateRepository.updateRequisitionsInCandidate(
          candidateID,
          newRequisitionsOfCandidate,
          email,
          transaction,
        );
      if (!candidateUpdateResponse) {
        throw {
          statusCode: 500,
          message: 'Unable to update requisitions in candidate',
        };
      }
      const updatedBuAndVerticalInCandidate =
        await this.candidateService.updateBusinessUnitAndVerticalInCandidateWithTransaction(
          candidateID,
          requisitionDetails?.businessUnit ?? null,
          requisitionDetails?.vertical ?? null,
          email,
          transaction,
        );
      if (!updatedBuAndVerticalInCandidate) {
        throw {
          statusCode: 500,
          message: 'Unable to update businessUnit and vertical in candidates',
        };
      }
      return {
        applicationID: applicationResponse?.applicationID,
        interviewIDs,
        feedbackIDs,
      };
    } catch (error) {
      throw error;
    }
  }
  public async revertApplicationFromTechnicalHold(
    applicationID: number,
    emailOfRequestedUser: string,
    roleOfRequestedUser: string,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails) {
        throw new Error(`Application with this id doesn't exist`);
      }
      const candidateDetails =
        await this.candidateRepository.readByIdWithTransaction(
          applicationDetails.candidateID,
          transaction,
        );
      if (candidateDetails?.candidateStatus !== candidateStatus.ACTIVE) {
        throw new Error(`Candidate is not assigned in a requisition`);
      }
      if (candidateDetails?.isCandidateValid === false) {
        throw new Error(`Candidate has already been deleted`);
      }
      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          applicationDetails.requisitionID,
          transaction,
        );
      if (!requisitionDetails) {
        throw new Error(`Requisition with this id doesn't exist`);
      }
      if (requisitionDetails.requisitionStatus !== requisitionStatus.ACTIVE) {
        throw new Error(`Requisition is not active`);
      }
      let updatedApplication = null;
      //get the manager of the applicationOwner
      const applicationOwner = applicationDetails?.owner ?? '';
      const managerEmail =
        await this.userService.findManagerOfUser(applicationOwner);
      if (
        ([applicationOwner, managerEmail].includes(emailOfRequestedUser) ||
          [roles.ADMIN, roles.HEAD_HR, roles.BU_TA_HEAD].includes(
            roleOfRequestedUser,
          )) &&
        applicationDetails.isTechnicalHold
      ) {
        //update application and candidate's isTechnicalHold to false
        updatedApplication =
          await this.repository.updateIsTechnicalHoldWithTransaction(
            applicationID,
            false,
            emailOfRequestedUser,
            transaction,
          );

        await this.candidateRepository.updateIsTechnicalHoldWithTransaction(
          candidateDetails.candidateID as number,
          false,
          emailOfRequestedUser,
          transaction,
        );
      } else {
        throw new Error(`Unauthorized access/Application is not in hold state`);
      }
      return updatedApplication;
    } catch (error) {
      throw error;
    }
  }
  public async revertApplicationFromAbsconded(
    applicationID: number,
    emailOfRequestedUser: string,
    roleOfRequestedUser: string,
    transaction: Transaction,
  ) {
    //if it is after offer discussion state then get the joining date and location from application and add it in candidate
    //if it is in any interview scheduled state then change the interviewStatus and remove the feedbacks of the candidate
    // use the previous state in the application and add it in the applicationStatus and currentApplicationStatus of candidate
    // change candidate status to active
    // if candidateStatus is already active then restrict revert also if the applicationStatus is not in absconded
    //check all feedbacks . if feedback remarks is 'APPLICANT ABSCONDED' then remove the feedback and submittedBy
    // if the currentApplicationID is not the same as applicationID then restrict revert
    try {
      const applicationDetails = await this.repository.readByTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails) {
        throw new Error(`Application with this id doesn't exist`);
      }
      if (
        [
          applicationStatus.JOINED,
          applicationStatus.OFFER_DECLINED,
          applicationStatus.CANDIDATE_DROP,
          applicationStatus.MOVED,
        ].includes(applicationDetails?.applicationStatus) ||
        applicationDetails.isTechnicalHold
      ) {
        throw new Error('Application is already in end state/hold state');
      }
      const candidateDetails =
        await this.candidateRepository.readByIdWithTransaction(
          applicationDetails.candidateID,
          transaction,
        );
      if (!candidateDetails) {
        throw new Error(`Candidate doesn't exist`);
      }
      if (candidateDetails?.candidateStatus === candidateStatus.ACTIVE) {
        throw new Error(`Candidate is already assigned in a requisition`);
      }
      if (candidateDetails?.isCandidateValid === false) {
        throw new Error(`Candidate has already been deleted`);
      }
      if (candidateDetails?.currentApplicationID !== applicationID) {
        throw new Error(
          `Unable to revert the application as it is not the current application`,
        );
      }
      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          applicationDetails.requisitionID,
          transaction,
        );
      if (!requisitionDetails) {
        throw new Error(`Requisition with this id doesn't exist`);
      }
      if (requisitionDetails.requisitionStatus !== requisitionStatus.ACTIVE) {
        throw new Error(`Requisition is not active`);
      }
      const previousStatus = applicationDetails?.previousStatus ?? null;
      const currentStatus = applicationDetails?.applicationStatus ?? '';

      if (!previousStatus || currentStatus !== applicationStatus.ABSCONDED) {
        throw new Error('Cannot revert this application');
      }
      const dateOfJoining =
        applicationDetails?.dateOfJoining as DateOnlyDataType;
      const joiningLocation = applicationDetails?.joiningLocation as string;
      //candidate

      //update candidateStatus to active
      const updateSingleCandidateStatusWithTransaction =
        await this.candidateRepository.updateSingleCandidateStatusWithTransaction(
          applicationDetails.candidateID,
          emailOfRequestedUser,
          transaction,
        );
      //update currentApplicationStatus
      const updatedCurrentApplicationStatusInCandidate =
        await this.candidateRepository.updateCurrentApplicationStatusOfCandidate(
          applicationDetails.candidateID,
          previousStatus,
          emailOfRequestedUser,
          transaction,
        );
      //update abscond reason to null in candidate
      await this.candidateRepository.updateAbscondReasonInCandidateToNullInRevertWithTransaction(
        {
          candidateID: applicationDetails.candidateID,
          email: emailOfRequestedUser,
          transaction,
        },
      );
      //update dateOfJoining and joiningLocation in candidate from application
      await this.candidateRepository.updateJoiningLocationInCandidateWithTransaction(
        applicationDetails.candidateID,
        joiningLocation,
        emailOfRequestedUser,
        transaction,
      );
      await this.candidateRepository.updateDateOfJoiningInCandidateWithTransaction(
        applicationDetails.candidateID,
        dateOfJoining,
        emailOfRequestedUser,
        transaction,
      );

      return {};
    } catch (error) {
      throw error;
    }
  }
  public async updatePreviousStatusOfApplicationWithTransaction(
    applicationID: number,
    email: string,
    transaction: Transaction,
  ) {
    const applicationDetails = await this.repository.readByTransaction(
      applicationID,
      transaction,
    );
    const previousStatus = applicationDetails?.previousStatus ?? '';
    //remove previous status in application
    await this.repository.updatePreviousStatusOfApplicationWithTransaction(
      applicationID,
      null,
      email,
      transaction,
    );
    //update currentStatus of application stored in previousStatus
    await this.repository.updateApplicationStatusWithTransaction(
      applicationID,
      previousStatus,
      email,
      transaction,
    );
    //update abscond reason to null in application
    const response =
      await this.repository.updateAbscondReasonInApplicationToNullInRevertWithTransaction(
        { applicationID, email: email, transaction },
      );
    return response;
  }

  public async updateFeedbacksInAbscondRevert(
    applicationID: number,
    emailOfRequestedUser: string,
    roleOfRequestedUser: string,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByTransaction(
        applicationID,
        transaction,
      );
      const currentApplicationStatus =
        applicationDetails?.applicationStatus ?? '';

      if (
        ROUND_SCHEDULED_REGEX.test(applicationDetails?.previousStatus ?? '') &&
        currentApplicationStatus === applicationStatus.ABSCONDED
      ) {
        const allFeedbacksOfApplication =
          ((await this.feedbackRepository.findAllValidFeedbacksByApplicationIdWithTransaction(
            applicationID,
            transaction,
          )) ?? []) as any[];
        if (allFeedbacksOfApplication.length > 0) {
          for (const feedback of allFeedbacksOfApplication) {
            if (
              feedback?.feedbackStatus === feedbackStatus.REJECTED &&
              feedback?.overallRemarks === APPLICANT_ABSCONDED &&
              feedback?.submittedBy === AUTOMATICALLY_SUBMITTED
            ) {
              const response =
                await this.feedbackRepository.revertFeedbackFromApplicantAbsconded(
                  feedback.feedbackID,
                  emailOfRequestedUser,
                );
            }
          }
        }
      }
    } catch (err) {
      throw err;
    }
  }
  public async technicalHold(
    applicationID: number,
    emailOfRequestedUser: string,
    roleOfRequestedUser: string,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails) {
        throw new Error(`Application with this id doesn't exist`);
      }
      if (applicationDetails.isTechnicalHold) {
        throw new Error(`Application is already in technical hold`);
      }
      if (
        [
          applicationStatus.ABSCONDED,
          applicationStatus.CANDIDATE_DROP,
          applicationStatus.JOINED,
          applicationStatus.MOVED,
          applicationStatus.OFFER_DECLINED,
          applicationStatus.SCREEN_REJECT,
        ].includes(applicationDetails.applicationStatus) ||
        ROUND_REJECT_REGEX.test(applicationDetails?.applicationStatus ?? '')
      ) {
        throw new Error(`Unable to update application to technical hold`);
      }
      const candidateDetails =
        await this.candidateRepository.readByIdWithTransaction(
          applicationDetails.candidateID,
          transaction,
        );
      if (candidateDetails?.candidateStatus !== candidateStatus.ACTIVE) {
        throw new Error(`Candidate is not assigned in a requisition`);
      }
      if (candidateDetails?.isCandidateValid === false) {
        throw new Error(`Candidate has already been deleted`);
      }
      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          applicationDetails.requisitionID,
          transaction,
        );
      const getTaHeadsEmail =
        await this.requisitionRepository.getTaHeadEmailAndNameOfBUWithTransaction(
          requisitionDetails?.businessUnit ?? '',
          transaction,
        );
      if (!requisitionDetails) {
        throw new Error(`Requisition with this id doesn't exist`);
      }
      if (requisitionDetails.requisitionStatus !== requisitionStatus.ACTIVE) {
        throw new Error(`Requisition is not active`);
      }
      //get the manager of the applicationOwner
      const applicationOwner = applicationDetails?.owner ?? '';
      const managerEmail =
        await this.userService.findManagerOfUser(applicationOwner);

      let updatedApplication = null;
      if (
        ([applicationOwner, managerEmail].includes(emailOfRequestedUser) ||
          (roleOfRequestedUser === roles.BU_TA_HEAD &&
            getTaHeadsEmail.email.includes(emailOfRequestedUser)) ||
          [roles.ADMIN, roles.HEAD_HR].includes(roleOfRequestedUser)) &&
        applicationDetails.isTechnicalHold === false
      ) {
        //update application and candidate's isTechnicalHold flags to true
        updatedApplication =
          await this.repository.updateIsTechnicalHoldWithTransaction(
            applicationID,
            true,
            emailOfRequestedUser,
            transaction,
          );

        await this.candidateRepository.updateIsTechnicalHoldWithTransaction(
          candidateDetails.candidateID as number,
          true,
          emailOfRequestedUser,
          transaction,
        );
      } else {
        throw new Error(`Unauthorized access/Invalid state`);
      }
      return updatedApplication;
    } catch (error) {
      throw error;
    }
  }
  async updateDateOfJoiningForApplicant(
    applicationID: number,
    dateOfJoining: DateOnlyDataType,
    email: string,
    role: string,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByIdWithTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails)
        throw new Error('Unable to get the application details');

      if (applicationDetails.isTechnicalHold) {
        throw new Error('Application is in technical hold');
      }
      if (
        ![
          applicationStatus.OFFERED,
          applicationStatus.OFFER_DISCUSSION,
        ].includes(applicationDetails.applicationStatus)
      )
        throw new Error('Application is not in offered/offer discussion state');

      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          applicationDetails.requisitionID,
          transaction,
        );
      const getTaHeadsEmail =
        await this.requisitionRepository.getTaHeadEmailAndNameOfBUWithTransaction(
          requisitionDetails?.businessUnit ?? '',
          transaction,
        );
      if (!requisitionDetails)
        throw new Error('Unable to fetch requisition details');

      const applicationOwner = applicationDetails?.owner ?? '';
      let managerEmail = null;
      if (roles.HR_RECRUITER === role) {
        managerEmail =
          await this.userService.findManagerOfUser(applicationOwner);
      }
      if (
        (role === roles.HR_RECRUITER &&
          [applicationOwner, managerEmail].includes(email)) ||
        role === roles.ADMIN ||
        role === roles.HEAD_HR ||
        (role == roles.BU_TA_HEAD && getTaHeadsEmail.email.includes(email))
      ) {
        const candidateDetails: ICandidates = JSON.parse(
          JSON.stringify(
            await this.candidateRepository.readByIdWithTransaction(
              applicationDetails.candidateID,
              transaction,
            ),
          ),
        );
        if (candidateDetails.candidateStatus !== candidateStatus.ACTIVE) {
          throw new Error('Candidate is not assigned in a requisition');
        }

        const applicationResponse =
          await this.repository.updateDateOfJoiningInApplicationWithTransaction(
            applicationID,
            dateOfJoining,
            email,
            transaction,
          );
        const candidateResponse =
          await this.candidateRepository.updateDateOfJoiningInCandidateWithTransaction(
            applicationDetails.candidateID,
            dateOfJoining,
            email,
            transaction,
          );
        if (applicationResponse && candidateResponse) {
          return applicationResponse;
        } else {
          throw new Error('Unable to update joining date in application');
        }
      } else throw new Error('Unauthorized');
    } catch (error) {
      throw error;
    }
  }
  async updateOfferStatus(
    applicationID: number,
    offerStatus: number,
    offerStatusMessageToAdd: IOfferStatusMessage,
    email: string,
    role: string,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByIdWithTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails)
        throw new Error('Unable to get the application details');

      if (applicationDetails.isTechnicalHold) {
        throw new Error('Application is in technical hold');
      }
      if (
        ![applicationStatus.OFFERED].includes(
          applicationDetails.applicationStatus,
        )
      )
        throw new Error('Application is not in offered state');
      if (applicationDetails.offerStatus === offerStatus)
        throw new Error(
          'Current offer status is the same as the request to update',
        );
      let offerStatusMessage: IOfferStatusMessage[] =
        applicationDetails?.offerStatusMessage ?? [];
      offerStatusMessage = [offerStatusMessageToAdd, ...offerStatusMessage];

      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          applicationDetails.requisitionID,
          transaction,
        );
      const getTaHeadsEmail =
        await this.requisitionRepository.getTaHeadEmailAndNameOfBUWithTransaction(
          requisitionDetails?.businessUnit ?? '',
          transaction,
        );
      if (!requisitionDetails)
        throw new Error('Unable to fetch requisition details');

      const applicationOwner = applicationDetails?.owner ?? '';
      let managerEmail = null;
      if (roles.HR_RECRUITER === role) {
        managerEmail =
          await this.userService.findManagerOfUser(applicationOwner);
      }
      if (
        (role === roles.HR_RECRUITER &&
          [applicationOwner, managerEmail].includes(email)) ||
        role === roles.ADMIN ||
        role === roles.HEAD_HR ||
        (role === roles.BU_TA_HEAD && getTaHeadsEmail.email.includes(email))
      ) {
        const candidateDetails: ICandidates = JSON.parse(
          JSON.stringify(
            await this.candidateRepository.readByIdWithTransaction(
              applicationDetails.candidateID,
              transaction,
            ),
          ),
        );
        if (candidateDetails.candidateStatus !== candidateStatus.ACTIVE) {
          throw new Error('Candidate is not assigned in a requisition');
        }

        const applicationResponse =
          await this.repository.updateOfferStatusInApplication(
            applicationID,
            offerStatus,
            offerStatusMessage,
            email,
            transaction,
          );
        const candidateResponse =
          await this.candidateRepository.updateOfferStatusInCandidate(
            applicationDetails.candidateID,
            offerStatus,
            offerStatusMessage,
            email,
            transaction,
          );

        if (applicationResponse && candidateResponse) {
          return applicationResponse;
        } else {
          throw new Error('Unable to update offer status in application');
        }
      } else throw new Error('Unauthorized user!');
    } catch (error) {
      throw error;
    }
  }
  async updateOfferDetailsOfApplication(
    applicationID: number,
    offerDetails: offerDetailsAttributes,
    email: string,
    role: string,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByIdWithTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails)
        throw new Error('Unable to get the application details');
      if (applicationDetails.isTechnicalHold) {
        throw new Error('Application is in technical hold');
      }
      if (
        ![applicationStatus.OFFER_DISCUSSION].includes(
          applicationDetails.applicationStatus,
        )
      )
        throw new Error('Application is not in offer discussion state');

      const requisitionDetails =
        await this.requisitionRepository.readByIdWithTransaction(
          applicationDetails.requisitionID,
          transaction,
        );
      const getTaHeadsEmail =
        await this.requisitionRepository.getTaHeadEmailAndNameOfBUWithTransaction(
          requisitionDetails?.businessUnit ?? '',
          transaction,
        );
      if (!requisitionDetails)
        throw new Error('Unable to fetch requisition details');

      const applicationOwner = applicationDetails?.owner ?? '';
      let managerEmail = null;
      if (roles.HR_RECRUITER === role) {
        managerEmail =
          await this.userService.findManagerOfUser(applicationOwner);
      }
      if (
        (role === roles.HR_RECRUITER &&
          [applicationOwner, managerEmail].includes(email)) ||
        role === roles.ADMIN ||
        role === roles.HEAD_HR ||
        (role === roles.BU_TA_HEAD && getTaHeadsEmail.email.includes(email))
      ) {
        const offerToUpdate: Omit<
          offerDetailsAttributes,
          'dateOfJoining' | 'joiningLocation'
        > = {
          name: offerDetails.name,
          designation: offerDetails.designation,
          grade: offerDetails.grade,
          ctc: offerDetails.ctc,
          fixedCTC: offerDetails.fixedCTC,
          variableCTC: offerDetails.variableCTC,
          joiningBonus: offerDetails.joiningBonus,
          joiningBonusClauses: offerDetails.joiningBonusClauses,
          stocks: offerDetails.stocks,
          manager: offerDetails.manager,
          remarks: offerDetails.remarks,
          buRemarks: null,
          taRemarks: null,
        };

        const candidateDetails: ICandidates = JSON.parse(
          JSON.stringify(
            await this.candidateRepository.readByIdWithTransaction(
              applicationDetails.candidateID,
              transaction,
            ),
          ),
        );
        if (candidateDetails.candidateStatus !== candidateStatus.ACTIVE) {
          throw new Error('Candidate is not assigned in a requisition');
        }

        const applicationResponse =
          await this.repository.updateDateOfJoiningInApplicationWithTransaction(
            applicationID,
            offerDetails.dateOfJoining,
            email,
            transaction,
          );
        const candidateResponse =
          await this.candidateRepository.updateDateOfJoiningInCandidateWithTransaction(
            applicationDetails.candidateID,
            offerDetails.dateOfJoining,
            email,
            transaction,
          );

        const applicationUpdateResponse =
          await this.repository.updateJoiningLocationInApplicationWithTransaction(
            applicationID,
            offerDetails.joiningLocation,
            email,
            transaction,
          );
        const candidateUpdateResponse =
          await this.candidateRepository.updateJoiningLocationInCandidateWithTransaction(
            applicationDetails.candidateID,
            offerDetails.joiningLocation,
            email,
            transaction,
          );
        const updatedOfferDetails =
          await this.repository.updateOfferDetailsWithTransaction(
            applicationID,
            offerToUpdate,
            email,
            transaction,
          );

        if (applicationResponse && candidateResponse) {
          if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
            const getHeadHrEmail = await this.userService.getUsersByRoles(
              [roles.HEAD_HR],
              ['email'],
            );
            const parsedEmail = getHeadHrEmail.map(
              (userObject: any) => JSON.parse(JSON.stringify(userObject)).email,
            );

            //send Email to BU for offer letter approval
            const applicantData = { ...offerDetails, applicationID };
            const createdBy = email;
            //send email to head Hr for offer approval
            const allStakeHolderEmail = [...parsedEmail];
            allStakeHolderEmail.forEach((email: string) => {
              const generateTaApprovalEmailTemplate =
                getTemplateForTaHeadOfferApproval({
                  applicantData,
                  createdBy,
                  requisitionID: applicationDetails.requisitionID,
                });
              sendEmail(
                email,
                UPDATED_OFFER_VERIFICATION_SUBJECT,
                generateTaApprovalEmailTemplate,
              );
            });
          }

          // if (envConfiguration.IS_ALLOWED_TO_SEND_EMAIL) {
          //   buOwnerDetails.email.forEach((email: string) => {

          //     //change this to TA
          //     const generateBuApprovalEmailTemplate =
          //       getTemplateForBUOfferApproval({
          //         applicantData,
          //         createdBy,
          //         requisitionID: applicationDetails.requisitionID,
          //       });
          //     sendEmail(
          //       email,
          //       UPDATED_OFFER_VERIFICATION_SUBJECT,
          //       generateBuApprovalEmailTemplate,
          //     );
          //   });
          // }
          return updatedOfferDetails;
        } else {
          throw new Error('Unable to update offer details in application');
        }
      } else throw new Error('Unauthorized');
    } catch (error) {
      throw error;
    }
  }
  async getAllOffersForBU_Owner(
    role: string,
    email: string,
    page: number,
    pageSize: number,
    attributes: string[] | null,
    filters: Record<string, string>,
    requisitionFilters: Record<string, string>,
    applicationFilters: Record<string, string>,
    searchQuery: string,
    businessUnitFilters: string,
    order: string,
    orderKey: string,
  ) {
    const limit = pageSize;
    const offset = page * pageSize;
    let whereClause: Record<string, string> = { ...filters };
    if (searchQuery) {
      const searchConditions = {
        [Op.or]: [
          { candidateID: parseInt(searchQuery, 10) || null },
          { applicationID: parseInt(searchQuery, 10) || null },
          { requisitionID: parseInt(searchQuery, 10) || null },
          { name: { [Op.iLike]: `%${searchQuery}%` } },
          // { email: { [Op.iLike]: `%${searchQuery}%` } },
          // { phone: { [Op.iLike]: `%${searchQuery}%` } },
        ],
      };

      whereClause = {
        [Op.and]: [whereClause, searchConditions],
      };
    }
    let businessUnitDetailsOfUser = null;
    if (role === roles.BU_TA_HEAD) {
      businessUnitDetailsOfUser =
        await this.requisitionRepository.getBusinessUnitsForTaHead(email);
    } else {
      businessUnitDetailsOfUser =
        await this.requisitionRepository.getBusinessUnits(email);
    }
    let businessUnits = businessUnitDetailsOfUser.map(
      (bu) => bu.businessUnit as string,
    );
    if (
      [roles.ADMIN, roles.HEAD_HR, roles.HR_OPS, roles.FINANCE].includes(role)
    ) {
      const allBusinessUnits: IBusinessUnit[] =
        await this.requisitionRepository.getAllBusinessUnits();
      businessUnits = allBusinessUnits.map((bu) => bu.businessUnit as string);
    }

    if (businessUnitFilters) {
      if (businessUnits.includes(businessUnitFilters))
        businessUnits = [businessUnitFilters];
      else return [];
    }

    //applications which are offer_discussion,offered,bu reject in requisitions
    if (businessUnits.length === 0)
      throw new Error('User does not have any valid businessUnits');
    const applicationDetailsWithOffer =
      await this.repository.getOffersAndRequisitionDetails(
        businessUnits,
        attributes,
        limit,
        offset,
        role,
        whereClause,
        requisitionFilters,
        applicationFilters,
        order,
        orderKey,
      );
    return applicationDetailsWithOffer;
  }
  async updateOfferRemarksInOffer(
    applicationID: number,
    buRemarks: string,
    email: string,
  ) {
    const offerDetails = JSON.parse(
      JSON.stringify(
        await this.repository.getOfferForApplication(applicationID),
      ),
    );
    const updatedOfferObj: offerDetailsAttributes = {
      ...offerDetails.offerDetails,
      buRemarks,
    };
    return await this.repository.updateOfferDetails(
      applicationID,
      updatedOfferObj,
      email,
    );
  }

  async updateTaRemarksInOffer(
    applicationID: number,
    taRemarks: string,
    email: string,
  ) {
    const offerDetails = JSON.parse(
      JSON.stringify(
        await this.repository.getOfferForApplication(applicationID),
      ),
    );
    const updatedOfferObj: offerDetailsAttributes = {
      ...offerDetails.offerDetails,
      taRemarks,
    };
    return await this.repository.updateOfferDetails(
      applicationID,
      updatedOfferObj,
      email,
    );
  }

  async getAllDetailsOfCandidateForOffers(
    applicationID: number,
    email: string,
    role: string,
  ) {
    let businessUnitDetailsOfUser = null;
    if (role === roles.BU_TA_HEAD) {
      businessUnitDetailsOfUser =
        await this.requisitionRepository.getBusinessUnitsForTaHead(email);
    } else {
      businessUnitDetailsOfUser =
        await this.requisitionRepository.getBusinessUnits(email);
    }
    let businessUnits = businessUnitDetailsOfUser.map(
      (bu) => bu.businessUnit as string,
    );
    if (
      [roles.ADMIN, roles.HEAD_HR, roles.HR_OPS, roles.BU_TA_HEAD].includes(
        role,
      )
    ) {
      const allBusinessUnits: IBusinessUnit[] =
        await this.requisitionRepository.getAllBusinessUnits();
      businessUnits = allBusinessUnits.map((bu) => bu.businessUnit as string);
    }
    const applicationDetails = await this.repository.readByIdForOffers(
      applicationID,
      role,
    );
    if (!applicationDetails)
      throw new Error('Unable to get application details');

    const candidateDetails = JSON.parse(
      JSON.stringify(
        await this.candidateRepository.readByIdForOffers(
          applicationDetails.candidateID ?? null,
          role,
        ),
      ),
    );
    const requisitionDetails = JSON.parse(
      JSON.stringify(
        await this.requisitionRepository.readById(
          applicationDetails?.requisitionID ?? null,
        ),
      ),
    );

    const feedbackDetails = JSON.parse(
      JSON.stringify(
        await this.feedbackRepository.findByApplicationID(applicationID),
      ),
    );

    return {
      requisitionDetails,
      applicationDetails,
      feedbackDetails,
      candidateDetails,
    };
  }
  async getAllFeedbacksForApplication(applicationID: number): Promise<any> {
    return this.feedbackRepository.getFeedbacksByApplicationIDForReport(
      applicationID,
    );
  }
  async createScreeningQuestionnaire(
    applicationID: number,
    otp: string,
    dataObject: Array<Record<string, any>>,
    transaction: Transaction,
  ) {
    try {
      const applicationDetails = await this.repository.readByTransaction(
        applicationID,
        transaction,
      );
      if (!applicationDetails) {
        throw new Error('Application not found');
      }
      const otpInApplication = applicationDetails?.otp ?? null;
      if (!otpInApplication) {
        throw new Error('OTP not found in application');
      }
      if (otpInApplication !== otp.trim()) {
        throw new Error('Invalid OTP');
      }
      const response = await this.repository.createScreeningQuestionnaire(
        applicationID,
        dataObject,
        transaction,
      );
      await this.repository.updateOtpToNullInApplication(
        applicationID,
        transaction,
      );
      return response;
    } catch (err) {
      throw err;
    }
  }
  async checkForScreeningQuestionnaire(
    applicationID: number,
    transaction: Transaction,
  ) {
    const dataExists = await this.repository.getScreeningQuestionnaire(
      applicationID,
      transaction,
    );
    return dataExists?.dataObject as Record<string, any>[];
  }
  async getScreeningQuestionnaireWithoutTransaction(applicationID: number) {
    const dataExists =
      await this.repository.getScreeningQuestionnaireWithoutTransaction(
        applicationID,
      );
    return dataExists
      ? (dataExists?.dataObject as Record<string, any>[])
      : null;
  }

  async checkIsQuestionnaireEmailSent(applicationID: number) {
    return this.repository.checkIsQuestionnaireEmailSent(applicationID);
  }
  async updateIsQuestionnaireEmailSentAsTrue(applicationID: number) {
    return this.repository.updateIsQuestionnaireEmailSentAsTrue(applicationID);
  }
  async updateIsQuestionnaireEmailSentAsTrueWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ) {
    return this.repository.updateIsQuestionnaireEmailSentAsTrueWithTransaction(
      applicationID,
      transaction,
    );
  }
  async updateOtpInApplication(applicationID: number, otp: string) {
    return this.repository.updateOtpInApplication(applicationID, otp);
  }

  async getDateOfJoining(applicationID: number) {
    return this.repository.getDateOfJoining(applicationID);
  }
}

export default ApplicationService;
