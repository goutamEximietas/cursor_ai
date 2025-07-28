// import { Feedback } from '../models/Feedback.models';
import { ScreeningQuestionnaireAttributes } from 'database/models/screeningQuestionnaire';
import { col, DateOnlyDataType, fn, Op, Transaction } from 'sequelize';
import { InterviewAttributes } from '../../database/models/Interview.models';
import {
  applicationAttributes,
  requisitionAttributes,
  safeFetchAllowedAttributesForApplication,
} from '../../utils/allowedAttributes.utils';
import {
  applicationStatus,
  BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
  feedbackStatus,
  HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
  roles,
} from '../../utils/constants.utils';
import { getResourceProjectionAttributesAccordingToRole } from '../../utils/functions.utils';
import {
  ApplicationAttributes,
  conversationalRecruiterRemarkAttributes,
  FilterInterface,
  IOfferStatusMessage,
  offerDetailsAttributes,
} from '../models/Application.models';
import Repository from '../repository';
import RequisitionRepository from './RequisitionRepository';
import UserRepository from './UserRepository';
// const ApplicationModel =  require("../models/application")
const {
  Application: ApplicationModel,
  Feedback,
  Interview,
  Requisition,
  ScreeningQuestionnaire,
} = require('../modelDefinitions');
const requisitionRepository = new RequisitionRepository();
const userRepository = new UserRepository();
class ApplicationRepository
  implements Repository<ApplicationAttributes, string>
{
  read(): Promise<ApplicationAttributes[] | undefined> {
    throw new Error('Method not implemented.');
  }
  async readById(id: string): Promise<ApplicationAttributes | undefined> {
    const application = await ApplicationModel.findOne({
      where: { applicationID: id },
      attributes: [
        'applicationID',
        'requisitionID',
        'interviewRounds',
        'additionalInterviewRounds',
        'candidateID',
        'name',
        'email',
        'phone',
        'currentCTC',
        'expectedCTC',
        'noticePeriod',
        'currentLocation',
        'preferredLocation',
        'skills',
        'experience',
        'resumeFileKey',
        'applicationStatus',
        'source',
        'isInternalSourcing',
        'dateOfJoining',
        'createdBy',
        'updatedBy',
        'recruiterRemark',
        'conversationalRecruiterRemark',
        'screenRejectReason',
        'buRejectReason',
        'relevantExperience',
        'createdAt',
        'updatedAt',
        'countryCode',
        'owner',
        'movedFrom',
        'movedTo',
        'isTechnicalHold',
        'offerStatus',
        'joiningLocation',
        'otp',
        'isQuestionnaireEmailSent',
        'degree',
        'specialization',
      ],
    });
    if (application) {
      return application as any;
    } else {
      return undefined;
    }
  }
  async readByIDWithFieldOptions(
    applicationID: number,
    filedOptions?: string[],
  ): Promise<ApplicationAttributes | null> {
    const application = await ApplicationModel.findOne({
      where: { applicationID },
      attributes: filedOptions ?? [
        ...Object.keys(safeFetchAllowedAttributesForApplication),
      ],
    });
    return JSON.parse(JSON.stringify(application)) as ApplicationAttributes;
  }
  async readByIdForOffers(
    applicationID: number,
    role: string,
  ): Promise<ApplicationAttributes | null> {
    const application = await ApplicationModel.findOne({
      where: { applicationID },
      attributes: getResourceProjectionAttributesAccordingToRole(
        applicationAttributes,
        null,
        role,
      ),
    });
    return JSON.parse(JSON.stringify(application)) as ApplicationAttributes;
  }
  async readByIdWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ): Promise<ApplicationAttributes | undefined> {
    const application = await ApplicationModel.findOne({
      where: { applicationID },
      transaction,
    });
    if (application) {
      return JSON.parse(JSON.stringify(application)) as ApplicationAttributes;
    } else {
      return undefined;
    }
  }
  async readApplication(
    id: string,
    role: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    let updatedWhereConditionForApplication = {};
    if (![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(role)) {
      updatedWhereConditionForApplication = {
        where: { applicationID: id },
        attributes: [
          ...getResourceProjectionAttributesAccordingToRole(
            applicationAttributes,
            null,
            role,
          ),
          ...(await userRepository.getHiringManagerViewCtcAccess(email)),
        ],
      };
    } else {
      if (role === roles.HR_RECRUITER) {
        const reportees = await userRepository.getAllReportees(email);
        const userEmailsArray = [...reportees, email];
        updatedWhereConditionForApplication = {
          where: { applicationID: id, owner: { [Op.in]: userEmailsArray } },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              applicationAttributes,
              null,
              roles.HR_RECRUITER,
            ),
            ...HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
          ],
          replacements: {
            userEmail: email,
            allAllowedReportees: [...userEmailsArray],
          },
        };
      } else {
        const businessUnitAssigned =
          await requisitionRepository.getAssignedBusinessUnitsNameForTaHead(
            email,
          );
        updatedWhereConditionForApplication = {
          where: { applicationID: id },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              applicationAttributes,
              null,
              roles.BU_TA_HEAD,
            ),
            ...BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION(
              businessUnitAssigned as string[],
            ),
          ],
          replacements: {
            userEmail: email,
            businessUnit: businessUnitAssigned,
          },
        };
      }
    }

    const application = await ApplicationModel.findOne({
      ...updatedWhereConditionForApplication,
    });
    if (application) {
      return application as any;
    } else {
      return undefined;
    }
  }
  async readByStatus(
    status: string,
    page: number,
    pageSize: number,
    condition: FilterInterface,
  ): Promise<ApplicationAttributes | undefined> {
    let paginatedData = [];
    const offset = page * pageSize;
    paginatedData = await ApplicationModel.findAll({
      limit: pageSize,
      offset: offset,
      where: { applicationStatus: status, ...condition },
      order: [['createdAt', 'ASC']],
    });
    if (paginatedData) {
      return paginatedData as any;
    } else {
      return undefined;
    }
  }

  async getAllApplicationsWhichAreNotJoined(
    requisitionID: string,
    applicationIDs: number[],
  ) {
    const data = await ApplicationModel.findAll({
      where: {
        requisitionID: Number(requisitionID),
        applicationID: {
          [Op.notIn]: applicationIDs,
        },
        applicationStatus: { [Op.notIn]: [applicationStatus.MOVED] },
      },
    });
    return JSON.parse(JSON.stringify(data));
  }
  async create(
    entity: ApplicationAttributes,
  ): Promise<ApplicationAttributes | undefined> {
    try {
      const response = await ApplicationModel.create(entity as any);
      if (response) {
        return response.toJSON() as ApplicationAttributes;
      } else {
        return undefined;
      }
    } catch (err) {
      return undefined;
    }
  }
  async createWithTransaction(
    entity: Partial<ApplicationAttributes>,
    transaction: any,
  ): Promise<ApplicationAttributes | undefined> {
    try {
      const response = await ApplicationModel.create(entity as any, {
        transaction: transaction,
      });
      if (response) {
        return response.toJSON() as ApplicationAttributes;
      } else {
        return undefined;
      }
    } catch (err) {
      return undefined;
    }
  }
  async readByTransaction(
    applicationID: number,
    transaction: Transaction,
  ): Promise<ApplicationAttributes | null> {
    const application = await ApplicationModel.findOne({
      where: { applicationID },
      transaction,
    });
    return JSON.parse(JSON.stringify(application)) as ApplicationAttributes;
  }
  update(
    entity: ApplicationAttributes,
  ): Promise<ApplicationAttributes | undefined> {
    throw Error('Not Implemented');
  }
  async updateStatus(
    id: string,
    status: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { applicationStatus: status, updatedBy: email },
      { where: { applicationID: id } },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateOfferStatusToOne(
    applicationID: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { offerStatus: 1, updatedBy: email },
      { where: { applicationID } },
    );

    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateOfferStatusToNull(
    applicationID: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { offerStatus: null, updatedBy: email },
      { where: { applicationID } },
    );

    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateReasonInAbscond({
    applicationID,
    status,
    abscondReason,
    email,
  }: {
    applicationID: number;
    status: string;
    abscondReason: string;
    email: string;
  }): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { abscondReason, applicationStatus: status, updatedBy: email },
      { where: { applicationID } },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateAbscondReasonInApplicationToNullInRevertWithTransaction({
    applicationID,
    email,
    transaction,
  }: {
    applicationID: number;
    email: string;
    transaction: Transaction;
  }): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { abscondReason: null, updatedBy: email },
      { where: { applicationID }, transaction },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateReasonInScreenReject(
    applicationID: number,
    screenRejectReason: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { screenRejectReason, updatedBy: email },
      { where: { applicationID } },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateReasonInScreenSelect(
    applicationID: number,
    screenSelectReason: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { screenSelectReason, updatedBy: email },
      { where: { applicationID } },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateReasonInScreenRejectToNullWithTransaction(
    applicationID: number,
    email: string,
    transaction: Transaction,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = JSON.parse(
      JSON.stringify(
        await ApplicationModel.update(
          { screenRejectReason: null, updatedBy: email },
          { where: { applicationID }, transaction },
        ),
      ),
    );
    return updateApplication as ApplicationAttributes;
  }
  async updateReasonInScreenSelectToNullWithTransaction(
    applicationID: number,
    email: string,
    transaction: Transaction,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = JSON.parse(
      JSON.stringify(
        await ApplicationModel.update(
          { screenSelectReason: null, updatedBy: email },
          { where: { applicationID }, transaction },
        ),
      ),
    );
    return updateApplication as ApplicationAttributes;
  }
  async updateReasonInBUReject(
    applicationID: number,
    buRejectReason: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { buRejectReason, updatedBy: email },
      { where: { applicationID } },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateReasonInTaReject(
    applicationID: number,
    taRejectReason: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { taRejectReason, updatedBy: email },
      { where: { applicationID } },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateStatusWithTransaction(
    id: string,
    status: string,
    email: string,
    transaction: any,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { applicationStatus: status, updatedBy: email },
      { where: { applicationID: id }, transaction },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateApplicationStatusWithTransaction(
    applicationID: number,
    status: string,
    email: string,
    transaction: Transaction,
  ): Promise<ApplicationAttributes | undefined | boolean> {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { applicationStatus: status, updatedBy: email },
      {
        where: { applicationID },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows[0] ? false : updatedRows[0];
  }
  async updateIsTechnicalHold(
    applicationID: number,
    technicalHold: boolean,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    return await ApplicationModel.update(
      { isTechnicalHold: technicalHold, updatedBy: email },
      {
        where: { applicationID },
        returning: true,
      },
    );
  }

  async updateIsTechnicalHoldWithTransaction(
    applicationID: number,
    technicalHold: boolean,
    email: string,
    transaction: Transaction,
  ): Promise<ApplicationAttributes | undefined> {
    return await ApplicationModel.update(
      { isTechnicalHold: technicalHold, updatedBy: email },
      {
        where: { applicationID },
        transaction,
        returning: true,
      },
    );
  }

  async updateMovedTo(
    applicationID: number,
    email: string,
    movedTo: number,
    transaction: Transaction,
  ): Promise<ApplicationAttributes | undefined | boolean> {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { movedTo, updatedBy: email },
      {
        where: { applicationID },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows[0] ? false : updatedRows[0];
  }

  async readByRequisitionId(
    requisitionID: string,
    page: number,
    pageSize: number,
  ): Promise<ApplicationAttributes | undefined> {
    let paginatedData = [];
    const offset = page * pageSize;
    paginatedData = await ApplicationModel.findAll({
      limit: pageSize,
      offset: offset,
      where: { requisitionID },
      order: [['createdAt', 'ASC']],
    });
    if (paginatedData) {
      return paginatedData as any;
    } else {
      return undefined;
    }
  }

  async readByRequisitionIdAndFilter(
    page: number,
    pageSize: number,
    condition: FilterInterface,
    role: string,
    email: string,
  ): Promise<ApplicationAttributes[] | undefined> {
    let paginatedData = [];
    const offset = page * pageSize;
    let updatedWhereConditionForApplication = {};
    if (![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(role)) {
      updatedWhereConditionForApplication = {
        where: {
          ...condition,
        },
        // attributes: getResourceProjectionAttributesAccordingToRole(
        //   applicationAttributes,
        //   null,
        //   role,
        // ),
        attributes: [
          ...getResourceProjectionAttributesAccordingToRole(
            applicationAttributes,
            null,
            role,
          ),
          ...(await userRepository.getHiringManagerViewCtcAccess(email)),
        ],
      };
    } else {
      if (role === roles.HR_RECRUITER) {
        const allReportees = await userRepository.getAllReportees(email);
        const hasReportees = allReportees.length > 0;

        const userEmailsArray = hasReportees
          ? [...allReportees, email]
          : [email];
        updatedWhereConditionForApplication = {
          where: {
            owner: { [Op.in]: userEmailsArray },
            ...condition,
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              applicationAttributes,
              null,
              roles.HR_RECRUITER,
            ),
            ...HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
          ],
          replacements: {
            userEmail: email,
            allAllowedReportees: [...userEmailsArray],
          },
        };
      } else {
        const businessUnitAssigned =
          await requisitionRepository.getAssignedBusinessUnitsNameForTaHead(
            email,
          );
        updatedWhereConditionForApplication = {
          where: {
            ...condition,
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              applicationAttributes,
              null,
              roles.BU_TA_HEAD,
            ),
            ...BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION(
              businessUnitAssigned as string[],
            ),
          ],
          replacements: {
            userEmail: email,
            businessUnit: businessUnitAssigned,
          },
        };
      }
    }
    paginatedData = await ApplicationModel.findAll({
      limit: pageSize,
      offset: offset,
      ...updatedWhereConditionForApplication,
      order: [['applicationID', 'DESC']],
      raw: false,
    });
    if (paginatedData) {
      return paginatedData as any;
    } else {
      return undefined;
    }
  }

  delete(entity: ApplicationAttributes): ApplicationAttributes {
    throw new Error('Method not implemented.');
  }

  async getApplicantDetailsById(
    applicationID: number,
  ): Promise<{ name: string | undefined; resumeFileKey: JSON | undefined }> {
    const application = await ApplicationModel.findOne({
      where: { applicationID },
    });

    if (application) {
      const appAttributes = application.toJSON() as ApplicationAttributes;
      return {
        name: appAttributes.name,
        resumeFileKey: appAttributes.resumeFileKey as any,
      };
    } else {
      return {
        name: undefined,
        resumeFileKey: undefined,
      };
    }
  }

  async getApplicantDetailsByIdWithWhereClause(
    applicationID: any,
    where: any,
  ): Promise<
    | {
        name: string | undefined;
        resumeFileKey: JSON | undefined;
        candidateID: number;
        applicationStatus: string;
      }
    | undefined
  > {
    const application = await ApplicationModel.findOne({
      where: {
        applicationID: applicationID,
        ...where,
      },
    });

    if (application) {
      const appAttributes = application.toJSON() as ApplicationAttributes;
      return {
        name: appAttributes.name,
        resumeFileKey: appAttributes.resumeFileKey as any,
        candidateID: appAttributes.candidateID,
        applicationStatus: appAttributes.applicationStatus,
      };
    } else {
      return undefined;
    }
  }
  async readNumberOfApplicationsByRequisitionID(
    requisitionID: string,
  ): Promise<any> {
    const numberOfApplications = await ApplicationModel.count({
      where: { requisitionID },
    });
    return numberOfApplications;
  }

  async readNumberOfApplicationsByRequisitionIDandFilters(
    requisitionID: string,
    filters: any,
    role: string,
    email: string,
    // page: number,
    // pageSize: number,
  ): Promise<any> {
    // const offset = page * pageSize;
    // const limit = pageSize;
    let numberOfApplications = 0;
    if (role === roles.HR_RECRUITER) {
      const reportees = await userRepository.getAllReportees(email);
      const userEmailsArray = [...reportees, email];

      numberOfApplications = await ApplicationModel.count({
        where: {
          [Op.and]: [{ requisitionID }, { ...filters }],
          owner: { [Op.in]: userEmailsArray },
        },
      });
    } else {
      numberOfApplications = await ApplicationModel.count({
        where: {
          [Op.and]: [{ requisitionID }, { ...filters }],
        },
      });
    }
    return numberOfApplications;
  }

  // for reports
  async readAllApplicationsAndFeedbacksByRequisitionID(
    requisitionID: string,
  ): Promise<any> {
    try {
      const data = await ApplicationModel.findAll({
        where: { requisitionID: Number(requisitionID) },
        attributes: [
          'applicationID',
          'name',
          'applicationStatus',
          'candidateID',
          'email',
          'phone',
          'skills',
          'currentCTC',
          'expectedCTC',
          'noticePeriod',
          'experience',
          'requisitionID',
          'interviewRounds',
          'createdBy',
          'createdAt',
          'countryCode',
          'dateOfJoining',
          'joiningLocation',
          'relevantExperience',
          'currentCompany',
          'owner',
          'currentLocation',
          'preferredLocation',
          'isTechnicalHold',
          'offerStatus',
          'tags',
          'degree',
          'specialization',
        ],
      });
      const applicationIds: any = data.map(
        (app: any) => app?.dataValues?.applicationID,
      );
      const feedbacks = await Feedback.findAll({
        where: { applicationID: applicationIds },
        attributes: [
          'applicationID',
          'roundName',
          'overallRemarks',
          'feedbackStatus',
          'roundNumber',
        ],
      });
      const interviews = JSON.parse(
        JSON.stringify(
          await Interview.findAll({
            where: { applicationID: applicationIds },
            attributes: ['applicationID', 'date', 'interviewers'],
          }),
        ),
      );
      const applicationsWithFeedbacks = data.map((application: any) => {
        const applicationID = application.dataValues.applicationID;
        const applicationFeedbacks = feedbacks.filter(
          (feedback: any) =>
            feedback.dataValues.applicationID === applicationID,
        );
        const applicationInterviews = interviews.filter(
          (interview: Partial<InterviewAttributes>) =>
            interview.applicationID === applicationID,
        );

        return {
          ...application.dataValues,
          Feedbacks: applicationFeedbacks,
          Interviews: applicationInterviews,
        };
      });
      return applicationsWithFeedbacks;
    } catch (err) {
      return [];
    }
  }
  async readAllApplicationsAndFeedbacksByRequisitionIDWithRole(
    requisitionID: string,
    role: string,
    email: string,
  ): Promise<any> {
    try {
      let updatedWhereConditionForApplication = {};
      if (![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(role)) {
        updatedWhereConditionForApplication = {
          where: { requisitionID: Number(requisitionID) },
          // attributes: getResourceProjectionAttributesAccordingToRole(
          //   applicationAttributes,
          //   null,
          //   role,
          // ),
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              applicationAttributes,
              null,
              role,
            ),
            ...(await userRepository.getHiringManagerViewCtcAccess(email)),
          ],
        };
      } else {
        if (role === roles.HR_RECRUITER) {
          const reportees = await userRepository.getAllReportees(email);
          const userEmailsArray = [...reportees, email];
          updatedWhereConditionForApplication = {
            where: { requisitionID: Number(requisitionID) },
            attributes: [
              ...getResourceProjectionAttributesAccordingToRole(
                applicationAttributes,
                null,
                roles.HR_RECRUITER,
              ),
              ...HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
            ],
            replacements: {
              userEmail: email,
              allAllowedReportees: [...userEmailsArray],
            },
          };
        } else {
          const businessUnitAssigned =
            await requisitionRepository.getAssignedBusinessUnitsNameForTaHead(
              email,
            );
          updatedWhereConditionForApplication = {
            where: { requisitionID: Number(requisitionID) },
            attributes: [
              ...getResourceProjectionAttributesAccordingToRole(
                applicationAttributes,
                null,
                roles.BU_TA_HEAD,
              ),
              ...BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION(
                businessUnitAssigned as string[],
              ),
            ],
            replacements: {
              userEmail: email,
              businessUnit: businessUnitAssigned,
            },
          };
        }
      }
      const data = await ApplicationModel.findAll({
        ...updatedWhereConditionForApplication,
      });
      const applicationIds: any = data.map(
        (app: any) => app?.dataValues?.applicationID,
      );
      const feedbacks = await Feedback.findAll({
        where: { applicationID: applicationIds },
        attributes: [
          'applicationID',
          'roundName',
          'overallRemarks',
          'feedbackStatus',
          'roundNumber',
        ],
      });
      const interviews = JSON.parse(
        JSON.stringify(
          await Interview.findAll({
            where: { applicationID: applicationIds },
            attributes: ['applicationID', 'date', 'interviewers'],
          }),
        ),
      );
      const applicationsWithFeedbacks = data.map((application: any) => {
        const applicationID = application.dataValues.applicationID;
        const applicationFeedbacks = feedbacks.filter(
          (feedback: any) =>
            feedback.dataValues.applicationID === applicationID,
        );
        const applicationInterviews = interviews.filter(
          (interview: Partial<InterviewAttributes>) =>
            interview.applicationID === applicationID,
        );
        return {
          ...application.dataValues,
          Feedbacks: applicationFeedbacks,
          Interviews: applicationInterviews,
        };
      });
      return applicationsWithFeedbacks;
    } catch (err) {
      return [];
    }
  }
  async readAllApplicationsAndFeedbacksByRequisitionIdForHiringManager(
    requisitionID: string,
    email: string,
  ): Promise<any> {
    try {
      const data = await ApplicationModel.findAll({
        where: { requisitionID: Number(requisitionID) },
        attributes: [
          'applicationID',
          'name',
          'applicationStatus',
          'candidateID',
          'email',
          'phone',
          'skills',
          'noticePeriod',
          'experience',
          'requisitionID',
          'interviewRounds',
          'countryCode',
          'createdAt',
          'dateOfJoining',
          'joiningLocation',
          'createdBy',
          'relevantExperience',
          'currentCompany',
          'owner',
          'currentLocation',
          'preferredLocation',
          'isTechnicalHold',
          'offerStatus',
          'tags',
          'degree',
          'specialization',
          ...(await userRepository.getHiringManagerViewCtcAccess(email)),
        ],
      });
      const applicationIds: any = data.map(
        (app: any) => app?.dataValues?.applicationID,
      );
      const feedbacks = await Feedback.findAll({
        where: { applicationID: applicationIds },
        attributes: [
          'applicationID',
          'roundName',
          'overallRemarks',
          'feedbackStatus',
          'roundNumber',
        ],
      });
      const interviews = JSON.parse(
        JSON.stringify(
          await Interview.findAll({
            where: { applicationID: applicationIds },
            attributes: ['applicationID', 'date', 'interviewers'],
          }),
        ),
      );
      const applicationsWithFeedbacks = data.map((application: any) => {
        const applicationID = application.dataValues.applicationID;
        const applicationFeedbacks = feedbacks.filter(
          (feedback: any) =>
            feedback.dataValues.applicationID === applicationID,
        );
        const applicationInterviews = interviews.filter(
          (interview: Partial<InterviewAttributes>) =>
            interview.applicationID === applicationID,
        );
        return {
          ...application.dataValues,
          Feedbacks: applicationFeedbacks,
          Interviews: applicationInterviews,
        };
      });
      return applicationsWithFeedbacks;
    } catch (err) {
      return [];
    }
  }
  async readAllApplicationsAndFeedbacksByRequisitionIDs(
    requisitionIDs: string[],
  ): Promise<any[]> {
    try {
      ApplicationModel.hasMany(Feedback, { foreignKey: 'applicationID' });
      Feedback.belongsTo(ApplicationModel, { foreignKey: 'applicationID' });

      ApplicationModel.hasMany(Interview, { foreignKey: 'applicationID' });
      Interview.belongsTo(ApplicationModel, { foreignKey: 'applicationID' });

      Requisition.hasMany(ApplicationModel, { foreignKey: 'requisitionID' });
      ApplicationModel.belongsTo(Requisition, { foreignKey: 'requisitionID' });

      const applications = await ApplicationModel.findAll({
        where: {
          requisitionID: {
            [Op.in]: requisitionIDs.map(Number),
          },
        },
        attributes: [
          'applicationID',
          'name',
          'applicationStatus',
          'candidateID',
          'email',
          'phone',
          'skills',
          'currentCTC',
          'expectedCTC',
          'noticePeriod',
          'experience',
          'requisitionID',
          'interviewRounds',
          'createdBy',
          'createdAt',
          'countryCode',
          'dateOfJoining',
          'joiningLocation',
          'relevantExperience',
          'currentCompany',
          'owner',
          'currentLocation',
          'preferredLocation',
          'isTechnicalHold',
          'offerStatus',
          'tags',
          'degree',
          'specialization',
        ],
        include: [
          {
            model: Feedback,
            as: 'Feedbacks',
            attributes: [
              'applicationID',
              'roundName',
              'overallRemarks',
              'feedbackStatus',
              'roundNumber',
            ],
          },
          {
            model: Interview,
            as: 'Interviews',
            attributes: [
              'applicationID',
              'date',
              'interviewers',
              'roundNumber',
            ],
          },
          {
            model: Requisition,

            attributes: [
              'requisitionID',
              'designation',
              'minExperience',
              'maxExperience',
              'client',
              'project',
              'businessUnit',
              'title',
              'vertical',
              'requisitionStatus',
              'location',
            ],
          },
        ],
        order: [
          ['requisitionID', 'DESC'],
          ['applicationID', 'DESC'],
        ],
      });

      // Structure it as: [{...applicationFields, Feedbacks: [...], Interviews: [...]}]
      const formattedApplications = applications.map((app: any) => {
        const {
          Feedbacks = [],
          Interviews = [],
          ...rest
        } = app.get({ plain: true });
        return {
          ...rest,
          Feedbacks,
          Interviews,
        };
      });

      return formattedApplications;
    } catch (err) {
      console.error(
        'Error in readAllApplicationsAndFeedbacksByRequisitionIDs:',
        err,
      );
      return [];
    }
  }

  async readAllApplicationsAndFeedbacksByRequisitionIDsForHiringManager(
    requisitionIDs: string[],
    email: string,
  ): Promise<any[]> {
    try {
      // Dynamically get visible CTC fields for this hiring manager
      const ctcFields =
        await userRepository.getHiringManagerViewCtcAccess(email);

      ApplicationModel.hasMany(Feedback, { foreignKey: 'applicationID' });
      ApplicationModel.hasMany(Interview, { foreignKey: 'applicationID' });

      Feedback.belongsTo(ApplicationModel, { foreignKey: 'applicationID' });
      Interview.belongsTo(ApplicationModel, { foreignKey: 'applicationID' });

      Requisition.hasMany(ApplicationModel, { foreignKey: 'requisitionID' });
      ApplicationModel.belongsTo(Requisition, { foreignKey: 'requisitionID' });

      const applications = await ApplicationModel.findAll({
        where: {
          requisitionID: {
            [Op.in]: requisitionIDs.map(Number),
          },
        },
        attributes: [
          'applicationID',
          'name',
          'applicationStatus',
          'candidateID',
          'email',
          'phone',
          'skills',
          'noticePeriod',
          'experience',
          'requisitionID',
          'interviewRounds',
          'countryCode',
          'createdAt',
          'dateOfJoining',
          'joiningLocation',
          'createdBy',
          'relevantExperience',
          'currentCompany',
          'owner',
          'currentLocation',
          'preferredLocation',
          'isTechnicalHold',
          'offerStatus',
          'tags',
          'degree',
          'specialization',
          ...ctcFields,
        ],
        include: [
          {
            model: Feedback,
            as: 'Feedbacks',
            attributes: [
              'applicationID',
              'roundName',
              'overallRemarks',
              'feedbackStatus',
              'roundNumber',
            ],
          },
          {
            model: Interview,
            as: 'Interviews',
            attributes: [
              'applicationID',
              'date',
              'interviewers',
              'roundNumber',
            ],
          },
          {
            model: Requisition,
            attributes: [
              'requisitionID',
              'designation',
              'minExperience',
              'maxExperience',
              'client',
              'project',
              'businessUnit',
              'title',
              'vertical',
              'requisitionStatus',
              'location',
            ],
          },
        ],
        order: [
          ['requisitionID', 'DESC'],
          ['applicationID', 'DESC'],
        ],
      });

      //Convert to plain JSON structure
      const applicationsWithFeedbacks = applications.map((app: any) => {
        const {
          Feedbacks = [],
          Interviews = [],
          ...rest
        } = app.get({ plain: true });
        return {
          ...rest,
          Feedbacks,
          Interviews,
        };
      });

      return applicationsWithFeedbacks;
    } catch (err) {
      console.error(
        'Error in readAllApplicationsAndFeedbacksByRequisitionIDsForHiringManager:',
        err,
      );
      return [];
    }
  }

  async readApplicationsByRequisitionIDAndCandidateID(
    requisitionID: string,
    candidateID: string,
  ) {
    const data = await ApplicationModel.findAll({
      where: {
        requisitionID: Number(requisitionID),
        candidateID: Number(candidateID),
      },
    });
    return data;
  }
  async readApplicationsByRequisitionIDAndCandidateIdWithTransaction(
    requisitionID: number,
    candidateID: number,
    transaction: Transaction,
  ) {
    const data = await ApplicationModel.findAll({
      where: {
        requisitionID: Number(requisitionID),
        candidateID: Number(candidateID),
      },
      transaction,
    });
    return data;
  }

  async readApplicationByRequisitionId(requisitionID: any) {
    let applicationData = [];
    applicationData = await ApplicationModel.findAll({
      where: { requisitionID, isTechnicalHold: false },
    });
    return applicationData;
  }
  async readNumberOfApplicationByRequisitionIdWhichAreTechnicalHold(
    requisitionID: any,
  ) {
    let applicationData = [];
    applicationData = await ApplicationModel.count({
      where: { requisitionID, isTechnicalHold: true },
    });
    return applicationData;
  }

  async readApplicationByRequisitionIdWithTransaction(
    requisitionID: any,
    transaction: Transaction,
  ) {
    const applications = JSON.parse(
      JSON.stringify(
        await ApplicationModel.findAll({
          where: {
            requisitionID,
            applicationStatus: { [Op.notIn]: [applicationStatus.MOVED] },
          },
          transaction,
        }),
      ),
    );
    const candidateIDs = applications.map(
      (application: ApplicationAttributes) => {
        return application.candidateID;
      },
    );
    const applicationIDs = applications.map(
      (application: ApplicationAttributes) => {
        return application.applicationID;
      },
    );
    return { candidateIDs, applicationIDs };
  }

  async updateInterviewRounds(
    applicationID: string,
    newInterviewRoundName: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const application = await ApplicationModel.findOne({
      where: { applicationID },
    });

    if (!application) {
      throw new Error('Application not found');
    }

    // const existingInterviewRounds = Array.isArray(application.interviewRounds) ? application.interviewRounds : [];
    const existingInterviewRounds = application.interviewRounds;
    const additionalRounds = application.additionalInterviewRounds;
    // Append new interview rounds to the existing interviewRounds array and the additional interview round array
    application.interviewRounds = [
      ...existingInterviewRounds,
      newInterviewRoundName,
    ];
    application.additionalInterviewRounds = [
      ...additionalRounds,
      newInterviewRoundName,
    ];
    application.updatedBy = email;
    await application.save();
    return application as any;
  }
  async addDateOfJoiningInApplication(
    applicationID: number,
    dateOfJoining: DateOnlyDataType | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { dateOfJoining, updatedBy: email },
      {
        where: {
          applicationID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async addJoiningLocationInApplication(
    applicationID: number,
    joiningLocation: string | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { joiningLocation, updatedBy: email },
      {
        where: {
          applicationID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }

  async updatePreviousStatusOfApplication(
    applicationID: number,
    previousStatus: string | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { previousStatus, updatedBy: email },
      {
        where: { applicationID },
        returning: true,
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }

  async updatePreviousStatusOfApplicationWithTransaction(
    applicationID: number,
    previousStatus: string | null,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { previousStatus, updatedBy: email },
      {
        where: { applicationID },
        returning: true,
        transaction,
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }

  // async updateDetailsInRevertAbscond(applicationID: number) {

  // }

  async bulkAddDateOfJoiningInApplication(
    applicationIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { dateOfJoining, updatedBy: email },
      {
        where: { applicationID: applicationIDs },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async bulkAddJoiningLocationInApplication(
    applicationIDs: number[],
    joiningLocation: string | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { joiningLocation, updatedBy: email },
      {
        where: { applicationID: applicationIDs },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async bulkAddDateOfJoiningInApplicationWithTransaction(
    applicationIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { dateOfJoining, updatedBy: email },
      {
        where: { applicationID: applicationIDs },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async bulkAddJoiningLocationInApplicationWithTransaction(
    applicationIDs: number[],
    joiningLocation: string | null,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { joiningLocation, updatedBy: email },
      {
        where: { applicationID: applicationIDs },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async updateOfferDetails(
    applicationID: number,
    offerDetails: Partial<offerDetailsAttributes>,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { offerDetails, updatedBy: email },
      {
        where: {
          applicationID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }

  async getOfferDetails(applicationID: number) {
    return await ApplicationModel.findOne({
      where: {
        applicationID: Number(applicationID),
      },
      attributes: [
        'applicationID',
        'offerDetails',
        'dateOfJoining',
        'joiningLocation',
      ],
    });
  }
  async getOfferForApplication(applicationID: number) {
    return JSON.parse(
      JSON.stringify(
        await ApplicationModel.findOne({
          where: {
            applicationID: Number(applicationID),
          },
          attributes: ['offerDetails'],
        }),
      ),
    );
  }
  async updateScreenedByInApplications(applicationID: number, email: string) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { screenedBy: email },
      {
        where: {
          applicationID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }

  async getActiveApplicationByCandidateIDWithTransaction(
    candidateID: number,
    transaction: Transaction,
  ) {
    const response = await ApplicationModel.findOne({
      where: {
        candidateID,
        applicationStatus: {
          [Op.notIn]: [
            applicationStatus.ABSCONDED,
            applicationStatus.BU_REJECT,
            applicationStatus.CANDIDATE_DROP,
            applicationStatus.JOINED,
            applicationStatus.OFFER_DECLINED,
            applicationStatus.SCREEN_REJECT,
            applicationStatus.MOVED,
          ],
          [Op.notRegexp]: '^B\\d+\\.L\\d+-REJECT$',
        },
      },
      order: [['applicationID', 'DESC']],
      transaction,
    });
    return JSON.parse(JSON.stringify(response));
  }

  async updateApplicationWithTransaction(
    applicationID: number,
    applicationDetails: Partial<ApplicationAttributes>,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { ...applicationDetails },
      {
        where: {
          applicationID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async getAllUnscreenedApplications(): Promise<ApplicationAttributes[]> {
    return await ApplicationModel.findAll({
      where: {
        applicationStatus: applicationStatus?.SCREENING,
      },
      attributes: ['applicationID', 'applicationStatus', 'requisitionID'],
    });
  }
  async updateDateOfJoiningInApplicationWithTransaction(
    applicationID: number,
    dateOfJoining: DateOnlyDataType,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { dateOfJoining, updatedBy: email },
      {
        where: {
          applicationID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateJoiningLocationInApplicationWithTransaction(
    applicationID: number,
    joiningLocation: string,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { joiningLocation, updatedBy: email },
      {
        where: {
          applicationID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateOfferStatusInApplication(
    applicationID: number,
    offerStatus: number,
    offerStatusMessage: IOfferStatusMessage[],
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { offerStatus, offerStatusMessage, updatedBy: email },
      {
        where: {
          applicationID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateOfferDetailsWithTransaction(
    applicationID: number,
    offerDetails: Partial<offerDetailsAttributes>,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { offerDetails, updatedBy: email },
      {
        where: {
          applicationID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async getOffersAndRequisitionDetails(
    businessUnits: string[],
    attributes: string[] | null,
    limit: number,
    offset: number,
    role: string,
    filters: Record<string, string>,
    requisitionFilters: Record<string, string>,
    applicationFilters: Record<string, string>,
    order: string,
    orderKey: string,
  ) {
    Requisition.hasMany(ApplicationModel, { foreignKey: 'requisitionID' });
    ApplicationModel.belongsTo(Requisition, { foreignKey: 'requisitionID' });

    const offersData = await ApplicationModel.findAll({
      where: {
        isTechnicalHold: false,
        applicationStatus: {
          [Op.in]: [
            applicationStatus.OFFER_DISCUSSION,
            applicationStatus.OFFERED,
            applicationStatus.BU_REJECT,
            applicationStatus.TA_OFFER_APPROVED,
            applicationStatus.TA_OFFER_REJECTED,
          ],
        },
        ...filters,
        ...applicationFilters,
      },
      attributes: [
        ...getResourceProjectionAttributesAccordingToRole(
          applicationAttributes,
          attributes,
          role,
        ),
        'offerDetails',
      ],
      include: [
        {
          model: Requisition,
          attributes: getResourceProjectionAttributesAccordingToRole(
            requisitionAttributes,
            attributes,
            role,
          ),
          where: {
            businessUnit: {
              [Op.in]: [...businessUnits],
            },
            ...requisitionFilters,
          },
          required: true,
        },
      ],
      raw: false,
      limit: limit,
      offset: offset,
      order: [
        [orderKey, order],
        ['candidateID', 'DESC'],
      ],
    });

    const totalOffersCount = await ApplicationModel.count({
      where: {
        isTechnicalHold: false,
        applicationStatus: {
          [Op.in]: [
            applicationStatus.OFFER_DISCUSSION,
            applicationStatus.OFFERED,
            applicationStatus.BU_REJECT,
            applicationStatus.TA_OFFER_APPROVED,
            applicationStatus.TA_OFFER_REJECTED,
          ],
        },
        ...filters,
        ...applicationFilters,
      },
      include: [
        {
          model: Requisition,
          where: {
            businessUnit: {
              [Op.in]: [...businessUnits],
            },
            ...requisitionFilters,
          },
          required: true,
        },
      ],
    });
    return {
      data: JSON.parse(JSON.stringify(offersData)),
      totalCount: totalOffersCount,
    };
  }

  async createScreeningQuestionnaire(
    applicationID: number,
    dataObject: Array<Record<string, any>>,
    transaction: Transaction,
  ) {
    try {
      const response = await ScreeningQuestionnaire.create(
        { applicationID, dataObject },
        {
          transaction: transaction,
        },
      );
      return response.toJSON() as ScreeningQuestionnaireAttributes;
    } catch (err) {
      throw err;
    }
  }
  async getScreeningQuestionnaire(
    applicationID: number,
    transaction: Transaction,
  ) {
    try {
      const response = await ScreeningQuestionnaire.findOne({
        where: { applicationID },
        transaction: transaction,
      });
      return response.toJSON() as ScreeningQuestionnaireAttributes;
    } catch (err) {
      return null;
    }
  }
  async getScreeningQuestionnaireWithoutTransaction(applicationID: number) {
    try {
      const response = await ScreeningQuestionnaire.findOne({
        where: { applicationID },
      });
      return response.toJSON() as ScreeningQuestionnaireAttributes;
    } catch (err) {
      return null;
    }
  }

  async updateOtpToNullInApplication(
    applicationID: number,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { otp: null },
      {
        where: {
          applicationID,
        },
        transaction,
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async checkIsQuestionnaireEmailSent(applicationID: number) {
    return await ApplicationModel.findOne({
      where: {
        applicationID,
        isQuestionnaireEmailSent: true,
      },
    });
  }
  async updateIsQuestionnaireEmailSentAsTrue(applicationID: number) {
    return await ApplicationModel.update(
      { isQuestionnaireEmailSent: true },
      {
        where: {
          applicationID,
        },
      },
    );
  }
  async updateIsQuestionnaireEmailSentAsTrueWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ) {
    return await ApplicationModel.update(
      { isQuestionnaireEmailSent: true },
      {
        where: {
          applicationID,
        },
        transaction,
      },
    );
  }
  async updateOtpInApplication(applicationID: number, otp: string) {
    return await ApplicationModel.update(
      { otp },
      {
        where: {
          applicationID,
        },
      },
    );
  }
  async getDateOfJoining(applicationID: number) {
    const response = JSON.parse(
      JSON.stringify(
        await ApplicationModel.findOne({
          where: {
            applicationID,
          },
        }),
      ),
    );
    return response?.dateOfJoining ?? null;
  }
  async updateRecruiterRemarks(
    applicationID: number,
    recruiterRemark: string,
    conversationalRecruiterRemark: conversationalRecruiterRemarkAttributes[],
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await ApplicationModel.update(
      { recruiterRemark, conversationalRecruiterRemark, updatedBy: email },
      {
        where: {
          applicationID,
        },
        transaction,
        returning: true,
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async getFeedbackReport(
    businessUnit: string,
    startDate: string,
    endDate: string,
  ) {
    ApplicationModel.hasMany(Feedback, { foreignKey: 'applicationID' });
    Feedback.belongsTo(ApplicationModel, { foreignKey: 'applicationID' });
    const results = await Feedback.findAll({
      attributes: [
        'submittedBy',
        [fn('TO_CHAR', col('Feedback.updatedAt'), 'MM-DD-YYYY'), 'updatedAt'],
        'feedbackStatus',
        'applicationID',
        'roundName',
        'roundNumber',
        [col('Application.name'), 'name'],
        [col('Application.candidateID'), 'candidateID'],
        [col('Application.applicationStatus'), 'applicationStatus'],
        [col('Application.requisitionID'), 'requisitionID'],
        [col('Application.businessUnit'), 'businessUnit'],
        [col('Application.owner'), 'owner'],
      ],

      include: [
        {
          model: ApplicationModel,
          as: 'Application', //Alias for ApplicationModel
          attributes: [],
          where: {
            businessUnit: businessUnit,
          },
          required: true, // ensures INNER JOIN
        },
      ],
      where: {
        feedbackStatus: {
          [Op.in]: [feedbackStatus.APPROVED, feedbackStatus.REJECTED],
        },
        updatedAt: {
          [Op.gte]: new Date(startDate),
          [Op.lte]: new Date(endDate),
        },
      },
      order: [[col('Feedback.updatedAt'), 'ASC']],
      raw: true,
    });
    return results;
  }
}

export default ApplicationRepository;
