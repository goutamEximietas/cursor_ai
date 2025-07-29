import { DateOnlyDataType, Op, Sequelize, Transaction } from 'sequelize';
import {
  applicationAttributes,
  candidateAttributes,
} from '../../utils/allowedAttributes.utils';
import {
  BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
  candidateStatus,
  HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
  roles,
} from '../../utils/constants.utils'; // const Candidates = require("../models/candidates")
import { getResourceProjectionAttributesAccordingToRole } from '../../utils/functions.utils';
import { ICandidates } from '../models/Candidates.models';
import Repository from '../repository';
import {
  conversationalRecruiterRemarkAttributes,
  IOfferStatusMessage,
} from 'database/models/Application.models';
import RequisitionRepository from './RequisitionRepository';
import { IBusinessUnit } from 'database/models/BusinessUnit.models';
import UserRepository from './UserRepository';
import { hash } from '../../utils/encryption.utils';
const {
  Candidate: Candidates,
  Application,
  Requisition,
  Feedback,
} = require('../modelDefinitions');

const requisitionRepository = new RequisitionRepository();
const userRepository = new UserRepository();
export class CandidateRepository implements Repository<ICandidates, string> {
  async read(): Promise<ICandidates[]> {
    const allCandidates = await Candidates.findAll({
      where: {
        isCandidateValid: true,
      },
      order: [['createdAt', 'ASC']],
    });
    return allCandidates as any;
  }

  async readById(candidateID: any): Promise<ICandidates | undefined> {
    const candidateDetails = await Candidates.findOne({
      where: {
        isCandidateValid: true,
        candidateID: candidateID,
      },
    });
    return candidateDetails as any;
  }
  async readByIdForOffers(
    candidateID: number,
    role: string,
  ): Promise<ICandidates | null> {
    const application = await Candidates.findOne({
      where: { candidateID },
      attributes: getResourceProjectionAttributesAccordingToRole(
        candidateAttributes,
        null,
        role,
      ),
    });
    //not required here for HM
    return JSON.parse(JSON.stringify(application)) as ICandidates;
  }
  async readByIdWithTransaction(
    candidateID: number,
    transaction: Transaction,
  ): Promise<ICandidates | undefined> {
    const candidateDetails = await Candidates.findOne({
      where: {
        isCandidateValid: true,
        candidateID: candidateID,
      },
      transaction,
    });
    return candidateDetails as any;
  }
  async updateOfferStatusInCandidate(
    candidateID: number,
    offerStatus: number,
    offerStatusMessage: IOfferStatusMessage[],
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { offerStatus, offerStatusMessage, updatedBy: email },
      {
        where: {
          candidateID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateByIdWithTransaction(
    candidateID: number,
    candidateData: Partial<ICandidates>,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { ...candidateData },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async readByEmailPhone(
    email: string,
    phone: string,
  ): Promise<ICandidates | undefined> {
    const whereClauseForQuery = { where: {} };
    const whereClause: any = [];

    if (email) {
      whereClause.push({ emailHash: hash(email) });
    }

    if (phone) {
      whereClause.push({ phoneHash: hash(phone) });
    }

    if (whereClause.length > 1) {
      whereClauseForQuery.where = { [Op.or]: [...whereClause] };
    } else {
      const clause = whereClause[0];
      whereClauseForQuery.where = { ...clause };
    }

    const candidateDetails = await Candidates.findOne({
      ...whereClauseForQuery,
    });

    return candidateDetails as any;
  }

  async readByEmailAndPhoneWithTransaction(
    email: string | null,
    phone: string | null,
    transaction: Transaction,
  ): Promise<ICandidates | undefined> {
    const whereClauseForQuery = { where: {} };
    const whereClause: any = [];
    if (email) {
      whereClause.push({ email: email.trim() });
    }
    if (phone) {
      whereClause.push({
        phone: phone.trim(),
      });
    }
    if (whereClause.length > 1) {
      whereClauseForQuery.where = { [Op.or]: [...whereClause] };
    } else {
      const clause = whereClause[0];
      whereClauseForQuery.where = { ...clause };
    }

    const candidateDetails = await Candidates.findOne({
      ...whereClauseForQuery,
      transaction,
    });
    return candidateDetails as any;
  }

  async create(entity: any): Promise<ICandidates> {
    const newCandidate = await Candidates.create(entity);
    return newCandidate as ICandidates;
  }
  async createWithTransaction(
    entity: any,
    transaction: any,
  ): Promise<ICandidates> {
    const newCandidate = await Candidates.create(entity, {
      transaction: transaction,
    });
    return newCandidate as ICandidates;
  }

  async updateCandidateAndApplicationAssigneeWithTransaction(
    previousOwnerEmail: string,
    newOwnerEmail: string,
    transaction: Transaction,
  ) {
    const [updatedCandidateCount] = await Candidates.update(
      { owner: newOwnerEmail },
      {
        where: {
          owner: previousOwnerEmail,
          isCandidateValid: true,
        },
        transaction,
        returning: true,
      },
    );
    const [updatedApplicationCount] = await Application.update(
      { owner: newOwnerEmail },
      {
        where: {
          owner: previousOwnerEmail,
        },
        transaction,
        returning: true,
      },
    );
    return { updatedCandidateCount, updatedApplicationCount };
  }
  async updateSingleCandidateOwnership(
    candidateID: string | number,
    newOwnerEmail: string,
    transaction: Transaction,
  ) {
    const [updatedCandidateCount] = await Candidates.update(
      { owner: newOwnerEmail },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        transaction,
        returning: true,
      },
    );

    const [updatedApplicationCount] = await Application.update(
      { owner: newOwnerEmail },
      {
        where: {
          candidateID,
        },
        transaction,
        returning: true,
      },
    );
    return { updatedCandidateCount, updatedApplicationCount };
  }
  update(entity: ICandidates): Promise<ICandidates> {
    throw new Error('Method not implemented.');
  }
  delete(entity: ICandidates): ICandidates {
    throw new Error('Method not implemented.');
  }
  async updateById(
    candidateID: any,
    entity: any,
  ): Promise<ICandidates | undefined> {
    const candidate = await Candidates.findOne({
      where: {
        candidateID: candidateID,
        isCandidateValid: true,
      },
    });

    Object.assign(candidate ?? {}, entity);
    const updatedCandidate = await candidate?.save();
    return updatedCandidate as ICandidates;
  }

  async deleteById(candidateID: any, email: string, role: string) {
    const candidate = await Candidates.findOne({
      where: {
        candidateID,
        isCandidateValid: true,
        candidateStatus: candidateStatus.PENDING,
      },
    });

    if (!candidate) {
      throw {
        statusCode: 500,
        message:
          'Candidate ID does not exist/Candidate is assigned in a requisition',
      };
    }

    if (candidate?.owner !== email && role === roles.HR_RECRUITER) {
      throw {
        statusCode: 500,
        message: 'Unauthorized',
      };
    }

    (candidate as any).isCandidateValid = false;
    (candidate as any).updatedBy = email;
    await candidate.save();
    // return isDeleted as ICandidates;
  }
  async getCandidatesAndApplications(
    candidateID: any,
    role: string,
    email: string,
  ): Promise<ICandidates | undefined> {
    let updatedWhereCondition: Record<string, any> = {};
    let updatedWhereConditionForApplication: Record<string, any> = {};

    if (![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(role)) {
      updatedWhereCondition = {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        attributes: [
          ...getResourceProjectionAttributesAccordingToRole(
            candidateAttributes,
            null,
            role,
          ),
          ...(await userRepository.getHiringManagerViewCtcAccess(email)),
        ],
      };
      updatedWhereConditionForApplication = {
        where: {
          candidateID: candidateID,
        },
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
        //get all the reportees of the recruiter
        const allReportees: string[] =
          await userRepository.getAllReportees(email);
        updatedWhereCondition = {
          where: {
            candidateID,
            isCandidateValid: true,
            // owner: email, //here the owner should be the recruiter or the manager of the recruiter
            owner: { [Op.in]: [...allReportees, email] },
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              candidateAttributes,
              null,
              roles.HR_RECRUITER,
            ),
            ...HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
          ],
          replacements: {
            userEmail: email,
            allAllowedReportees: [...allReportees, email],
          },
        };
        updatedWhereConditionForApplication = {
          where: {
            candidateID: candidateID,
            // owner: email,
            owner: { [Op.in]: [...allReportees, email] },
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
            allAllowedReportees: [...allReportees, email],
          },
        };
      } else {
        //for bu_ta head
        const businessUnitAssigned =
          await requisitionRepository.getAssignedBusinessUnitsNameForTaHead(
            email,
          );

        const businessUnitDataArray: IBusinessUnit[] =
          await requisitionRepository.getBusinessUnitsForTaHead(email);
        const assingedBusinessUnitsForTaHead = businessUnitDataArray.map(
          (item) => item.businessUnit,
        );

        updatedWhereCondition = {
          where: {
            [Op.and]: [
              { candidateID },
              { isCandidateValid: true },
              {
                [Op.or]: [
                  { owner: email },
                  {
                    [Op.or]: [
                      {
                        businessUnit: {
                          [Op.in]: assingedBusinessUnitsForTaHead,
                        },
                      },
                      { businessUnit: null },
                    ],
                  },
                ],
              },
            ],
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              candidateAttributes,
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
        updatedWhereConditionForApplication = {
          where: {
            candidateID: candidateID,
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

    const candidateDetails = await Candidates.findOne({
      ...updatedWhereCondition,
    });
    if (!candidateDetails) {
      throw {
        statusCode: 500,
        message: 'Unable to get candidate details',
      };
    }
    const applications = await Application.findAll({
      ...updatedWhereConditionForApplication,
    });
    // const applicationIDs:Array<number> =applications?.map((application:any) =>application?.dataValues?.candidateID);

    for (const application of applications) {
      const feedbacks = await Feedback.findAll({
        where: {
          applicationID: application.applicationID,
        },
      });
      application.dataValues.feedbacks = feedbacks;
    }
    return { ...candidateDetails?.get({ plain: true }), applications } as any;
  }

  async updateStatusAndRequisitionsInCandidate(
    candidateID: number,
    requisitionID: number,
    email: string,
  ) {
    try {
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.ACTIVE,
          abscondReason: null,
          updatedBy: email,
          requisitions: Sequelize.literal(
            `array_append("requisitions", ${Number(requisitionID)})`,
          ),
        },
        {
          where: {
            candidateID: Number(candidateID),
          },
        },
      );
      if (!res) {
        return Promise.resolve('Candidate with this ID not found');
      } else {
        return res as ICandidates;
      }
    } catch (error) {
      throw error;
    }
  }

  async updateRequisitionStatusOfCandidateAsPending(
    candidateID: number,
    email: string,
  ) {
    try {
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.PENDING,
          // currentApplicationStatus:"",
          updatedBy: email,
        },
        {
          where: {
            candidateID: Number(candidateID),
          },
        },
      );
      if (!res) {
        return Promise.resolve('Candidate with this ID not found');
      } else {
        return res as ICandidates;
      }
    } catch (error) {
      throw error;
    }
  }

  async updateCandidateStatus({
    candidateIDs,
    email,
  }: {
    candidateIDs: Array<number>;
    email: string;
  }): Promise<any> {
    try {
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.PENDING,
          updatedBy: email,
        },
        {
          where: {
            candidateID: {
              [Op.in]: candidateIDs.map((id: any) => Number(id)),
            },
          },
        },
      );
      return res;
    } catch (error) {
      // Handle error
      throw error;
    }
  }
  async updateCandidateStatusWithTransaction(
    candidateIDs: Array<number>,
    email: string,
    transaction: any,
  ) {
    try {
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.PENDING,
          updatedBy: email,
        },
        {
          where: {
            candidateID: {
              [Op.in]: candidateIDs.map((id: any) => Number(id)),
            },
          },
          transaction: transaction,
        },
      );
      return res;
    } catch (error) {
      // Handle error
      throw error;
    }
  }
  async updateSingleCandidateStatusWithTransaction(
    candidateID: number,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      {
        candidateStatus: candidateStatus.ACTIVE,
        updatedBy: email,
      },
      {
        where: {
          candidateID,
        },
        transaction,
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async countCandidatesWithWhereClause(
    where: Record<string, any>,
  ): Promise<number> {
    return await Candidates.count({ where });
  }
  async findCandidatesWithWhereClause(
    limit: number = 10,
    offset: number = 0,
    where: any,
    attributes: Array<string> | null,
    order: string,
    orderKey: string,
    role: string,
    email: string,
  ) {
    let updatedWhereCondition = {};
    if (![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(role)) {
      updatedWhereCondition = {
        where: {
          ...where,
        },
        attributes: [
          ...getResourceProjectionAttributesAccordingToRole(
            candidateAttributes,
            attributes,
            role,
          ),
          ...(await userRepository.getHiringManagerViewCtcAccess(email)),
        ],
      };
    } else {
      if (role === roles.HR_RECRUITER) {
        const allReportees: string[] =
          await userRepository.getAllReportees(email);
        updatedWhereCondition = {
          where: {
            ...where,
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              candidateAttributes,
              attributes,
              roles.HR_RECRUITER,
            ),
            ...HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
          ],
          replacements: {
            userEmail: email,
            allAllowedReportees: [...allReportees, email],
          },
        };
      } else {
        const businessUnitAssigned =
          await requisitionRepository.getAssignedBusinessUnitsNameForTaHead(
            email,
          );
        updatedWhereCondition = {
          where: {
            ...where,
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              candidateAttributes,
              attributes,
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
    Requisition.hasMany(Application, { foreignKey: 'requisitionID' });
    Application.belongsTo(Requisition, { foreignKey: 'requisitionID' });

    Candidates.hasMany(Application, { foreignKey: 'candidateID' });
    Application.belongsTo(Candidates, { foreignKey: 'candidateID' });

    const include = [
      {
        model: Application, // Include the Applications model
        as: 'Applications', // Ensure alias matches your Sequelize model association
        attributes: ['applicationID', 'requisitionID'], // Select relevant columns
        required: false, // Ensures only candidates with matching applications are fetched
        where: {
          applicationID: { [Op.col]: 'Candidates.currentApplicationID' }, // Match with candidate's currentApplicationID
        },
        include: [
          {
            model: Requisition, // Include the Requisitions model
            as: 'Requisition', // Ensure alias matches your Sequelize model association
            attributes: [
              'screeners',
              'hiringManager',
              'requisitionStatus',
              'isScreeningRequired',
              'businessUnit',
            ], // Select relevant columns
          },
        ],
      },
    ];
    console.log({ updatedWhereCondition });
    return Candidates.findAll({
      limit: limit,
      offset: offset,
      ...updatedWhereCondition,
      include,
      order: [[orderKey, order]],
    });
  }
  async findAllCandidatesWithoutPagination(
    where: any,
    attributes: Array<string> | null,
    role: string,
    email: string,
  ) {
    Requisition.hasMany(Application, { foreignKey: 'requisitionID' });
    Application.belongsTo(Requisition, { foreignKey: 'requisitionID' });

    Candidates.hasMany(Application, { foreignKey: 'candidateID' });
    Application.belongsTo(Candidates, { foreignKey: 'candidateID' });

    const include = [
      {
        model: Application, // Include the Applications model
        as: 'Applications', // Ensure alias matches your Sequelize model association
        attributes: ['applicationID', 'requisitionID'], // Select relevant columns
        required: true, // Ensures only candidates with matching applications are fetched
        where: {
          applicationID: { [Op.col]: 'Candidates.currentApplicationID' }, // Match with candidate's currentApplicationID
        },
        include: [
          {
            model: Requisition, // Include the Requisitions model
            as: 'Requisition', // Ensure alias matches your Sequelize model association
            attributes: ['screeners', 'hiringManager'], // Select relevant columns
          },
        ],
      },
    ];
    return Candidates.findAll({
      where: {
        ...where,
      },
      attributes: [
        ...getResourceProjectionAttributesAccordingToRole(
          candidateAttributes,
          attributes,
          role,
        ),
        ...(await userRepository.getHiringManagerViewCtcAccess(email)),
      ],
      include,
    });
  }

  // async getNumberOfCandidates() {
  //   const candidateCount = await Candidates.count({
  //     where: {
  //       isCandidateValid: true,
  //     },
  //   });

  //   return candidateCount;
  // }

  async updateCurrentApplicationStatusOfCandidate(
    candidateID: number,
    status: string,
    email: string,
    transaction: any,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { currentApplicationStatus: status, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        returning: true, // This ensures that the updated rows are returned
        transaction,
      },
    );
    return { updatedRowCount, updatedRows };
    // return updatedRows[0];
  }
  async updateCurrentApplicationStatusOfCandidateWithoutTransaction(
    candidateID: number,
    status: string,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { currentApplicationStatus: status, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return { updatedRowCount, updatedRows };
    // return updatedRows[0];
  }
  async updateCurrentApplicationStatusOfCandidateOnAbscondWithoutTransaction({
    candidateID,
    status,
    email,
    abscondReason,
  }: {
    candidateID: number;
    status: string;
    email: string;
    abscondReason: string;
  }) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { currentApplicationStatus: status, updatedBy: email, abscondReason },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return { updatedRowCount, updatedRows };
    // return updatedRows[0];
  }
  async addDateOfJoiningInCandidate(
    candidateID: number,
    dateOfJoining: DateOnlyDataType | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { dateOfJoining, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async addJoiningLocationInCandidate(
    candidateID: number,
    joiningLocation: string | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { joiningLocation, updatedBy: email },
      {
        where: {
          candidateID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateJoiningLocationInCandidateWithTransaction(
    candidateID: number,
    joiningLocation: string,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { joiningLocation, updatedBy: email },
      {
        where: {
          candidateID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async bulkAddDateOfJoiningInCandidate(
    candidateIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { dateOfJoining, updatedBy: email },
      {
        where: {
          candidateID: candidateIDs,
          isCandidateValid: true,
        },

        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async bulkAddJoiningLocationInCandidate(
    candidateIDs: number[],
    joiningLocation: string | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { joiningLocation, updatedBy: email },
      {
        where: {
          candidateID: candidateIDs,
          isCandidateValid: true,
        },

        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async bulkAddDateOfJoiningInCandidateWithTransaction(
    candidateIDs: number[],
    dateOfJoining: DateOnlyDataType | null,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { dateOfJoining, updatedBy: email },
      {
        where: {
          candidateID: candidateIDs,
          isCandidateValid: true,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async bulkAddJoiningLocationInCandidateWithTransaction(
    candidateIDs: number[],
    joiningLocation: string | null,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { joiningLocation, updatedBy: email },
      {
        where: {
          candidateID: candidateIDs,
          isCandidateValid: true,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }
  async updateRequisitionsInCandidate(
    candidateID: number,
    requisitions: number[],
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { requisitions, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows[0] ? false : updatedRows[0];
  }
  async getCandidateGlobalSearch(whereClause: Record<string, any>) {
    return await Candidates.findAll({
      ...whereClause,
    });
  }
  async updateDateOfJoiningInCandidateWithTransaction(
    candidateID: number,
    dateOfJoining: DateOnlyDataType,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { dateOfJoining, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  public async updateBusinessUnitAndVerticalInCandidateWithTransaction(
    candidateID: number,
    businessUnit: string | null,
    vertical: string | null,
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { businessUnit, vertical, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  public async updateBusinessUnitAndVerticalInCandidate(
    candidateID: number,
    businessUnit: string | null,
    vertical: string | null,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { businessUnit, vertical, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateIsTechnicalHold(
    candidateID: number,
    technicalHold: boolean,
    email: string,
  ): Promise<ICandidates | undefined> {
    return await Candidates.update(
      { isTechnicalHold: technicalHold, updatedBy: email },
      {
        where: { candidateID },
        returning: true,
      },
    );
  }

  async updateIsTechnicalHoldWithTransaction(
    candidateID: number,
    technicalHold: boolean,
    email: string,
    transaction: Transaction,
  ): Promise<ICandidates | undefined> {
    return await Candidates.update(
      { isTechnicalHold: technicalHold, updatedBy: email },
      {
        where: { candidateID },
        transaction,
        returning: true,
      },
    );
  }
  async updateOfferStatusToOne(
    candidateID: string | number,
    email: string,
  ): Promise<ICandidates | undefined> {
    const updateApplication = await Candidates.update(
      { offerStatus: 1, updatedBy: email },
      { where: { candidateID } },
    );

    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateOfferStatusToNull(
    candidateID: string | number,
    email: string,
  ): Promise<ICandidates | undefined> {
    const updateApplication = await Candidates.update(
      { offerStatus: null, updatedBy: email },
      { where: { candidateID } },
    );

    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateOfferStatusMessagesToEmptyArray(
    candidateID: string | number,
    email: string,
  ): Promise<ICandidates | undefined> {
    const updateApplication = await Candidates.update(
      { offerStatusMessage: [], updatedBy: email },
      { where: { candidateID } },
    );

    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async updateAbscondReasonInCandidateToNullInRevertWithTransaction({
    candidateID,
    email,
    transaction,
  }: {
    candidateID: number;
    email: string;
    transaction: Transaction;
  }): Promise<ICandidates | undefined> {
    const updatedCandidate = await Candidates.update(
      { abscondReason: null, updatedBy: email },
      { where: { candidateID }, transaction },
    );
    if (updatedCandidate) {
      return updatedCandidate as any;
    } else {
      return undefined;
    }
  }

  async updateRequisitionStatusOfCandidateAsActive(
    candidateID: number,
    email: string,
  ) {
    try {
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.ACTIVE,
          updatedBy: email,
        },
        {
          where: {
            candidateID: Number(candidateID),
          },
        },
      );
      if (!res) {
        return Promise.resolve('Candidate with this ID not found');
      } else {
        return res as ICandidates;
      }
    } catch (error) {
      throw error;
    }
  }

  async updateCurrentApplicationIdOfCandidateWithTransaction(
    candidateID: number,
    currentApplicationID: number,
    email: string,
    transaction: any,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { currentApplicationID, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        returning: true, // This ensures that the updated rows are returned
        transaction,
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateCurrentApplicationIdOfCandidate(
    candidateID: number,
    currentApplicationID: number,
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { currentApplicationID, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async updateRecruiterRemarks(
    candidateID: number,
    recruiterRemark: string,
    conversationalRecruiterRemark: conversationalRecruiterRemarkAttributes[],
    email: string,
    transaction: Transaction,
  ) {
    const [updatedRowCount, updatedRows] = await Candidates.update(
      { recruiterRemark, conversationalRecruiterRemark, updatedBy: email },
      {
        where: {
          candidateID,
          isCandidateValid: true,
        },
        transaction,
        returning: true,
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async getAllCandidatesForResumeSearch() {
    return await Candidates.findAll({
      where: {
        isCandidateValid: true,
      },
      attributes: [
        'candidateID',
        'name',
        'preferredLocation',
        'currentLocation',
        'skills',
        'noticePeriod',
        'experience',
        'resumeFileKey',
        'isCandidateValid',
        'createdBy',
        'updatedBy',
        'createdAt',
        'updatedAt',
        'candidateStatus',
        'requisitions',
        'currentApplicationStatus',
        'source',
        'recruiterRemark',
        'dateOfJoining',
        'relevantExperience',
        'referredBy',
        'owner',
        'currentCompany',
        'businessUnit',
        'vertical',
        'abscondReason',
        'isTechnicalHold',
        'conversationalRecruiterRemark',
        'offerStatus',
        'joiningLocation',
        'currentApplicationID',
        'tags',
        'degree',
        'specialization',
      ],
      order: [['updatedAt', 'DESC']],
    });
  }

  async getAllCandidatesForResumeSearchWithUpdatedDate(updatedAt: Date) {
    return await Candidates.findAll({
      where: {
        isCandidateValid: true,
        updatedAt: {
          [Op.gte]: updatedAt,
        },
      },
      attributes: [
        'candidateID',
        'name',
        'preferredLocation',
        'currentLocation',
        'skills',
        'noticePeriod',
        'experience',
        'resumeFileKey',
        'isCandidateValid',
        'createdBy',
        'updatedBy',
        'createdAt',
        'updatedAt',
        'candidateStatus',
        'requisitions',
        'currentApplicationStatus',
        'source',
        'recruiterRemark',
        'dateOfJoining',
        'relevantExperience',
        'referredBy',
        'owner',
        'currentCompany',
        'businessUnit',
        'vertical',
        'abscondReason',
        'isTechnicalHold',
        'conversationalRecruiterRemark',
        'offerStatus',
        'joiningLocation',
        'currentApplicationID',
        'tags',
        'degree',
        'specialization',
      ],
      order: [['updatedAt', 'DESC']],
    });
  }
}
