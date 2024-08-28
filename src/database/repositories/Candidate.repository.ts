import { DateOnlyDataType, Op, Sequelize, Transaction, where } from 'sequelize';
import { ICandidates } from '../models/Candidates.models';
import Repository from '../repository';
import {
  candidateStatus,
  MIGRATOR_USER_EMAIL,
  roles,
} from '../../utils/constants.utils'; // const Candidates = require("../models/candidates")
import { getResourceProjectionAttributesAccordingToRole } from '../../utils/functions.utils';
import {
  applicationAttributes,
  candidateAttributes,
} from '../../utils/allowedAttributes.utils';
const {
  Candidate: Candidates,
  Application,
  Feedback,
} = require('../modelDefinitions');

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
    return !updatedRows[0] ? false : updatedRows[0];
  }
  async readByEmailPhone(
    email: string,
    phone: string,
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

  async deleteById(candidateID: any) {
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
        message: 'Candidate ID does not exist/Candidate is in a requisition',
      };
    }

    (candidate as any).isCandidateValid = false;
    await candidate.save();
    // return isDeleted as ICandidates;
  }
  async getCandidatesAndApplications(
    candidateID: any,
    role: string,
    email: string,
  ): Promise<ICandidates | undefined> {
    let where: Record<string, any> = {};

    if (role === roles?.HR_RECRUITER) {
      where = {
        candidateID,
        isCandidateValid: true,
        createdBy: email,
      };
    } else {
      where = {
        candidateID,
        isCandidateValid: true,
      };
    }
    // console.log({ where, role, email });
    const candidateDetails = await Candidates.findOne({
      where: { ...where },
      attributes: getResourceProjectionAttributesAccordingToRole(
        candidateAttributes,
        null,
        role,
      ),
    });
    if (!candidateDetails) {
      throw {
        statusCode: 500,
        message: 'Unable to get candidate details',
      };
    }
    const applications = await Application.findAll({
      where: {
        candidateID: candidateID,
      },
      attributes: getResourceProjectionAttributesAccordingToRole(
        applicationAttributes,
        null,
        role,
      ),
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

    return { ...candidateDetails?.dataValues, applications } as any;
  }

  async updateStatusAndRequisitionsInCandidate(
    candidateID: number,
    requisitionID: number,
    email: string,
  ) {
    try {
      // console.log({ candidateID, requisitionID });
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.ACTIVE,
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
      // console.log(res)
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
      // console.log(res)
      if (!res) {
        return Promise.resolve('Candidate with this ID not found');
      } else {
        return res as ICandidates;
      }
    } catch (error) {
      throw error;
    }
  }

  async updateCandidateStatus(candidateIDs: Array<number>, email: string) {
    try {
      // console.log({candidateIDs});
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.PENDING,
          currentApplicationStatus: 'CANCELLED',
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
      console.error('Error occurred while updating candidate status:', error);
      throw error;
    }
  }
  async updateCandidateStatusWithTransaction(
    candidateIDs: Array<number>,
    email: string,
    transaction: any,
  ) {
    try {
      // console.log({candidateIDs});
      const res = await Candidates.update(
        {
          candidateStatus: candidateStatus.PENDING,
          currentApplicationStatus: 'CANCELLED',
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
      console.error('Error occurred while updating candidate status:', error);
      throw error;
    }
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
  ) {
    // console.log({orderKey,order})
    return Candidates.findAll({
      limit: limit,
      offset: offset,
      where: {
        ...where,
      },
      attributes: getResourceProjectionAttributesAccordingToRole(
        candidateAttributes,
        attributes,
        role,
      ),
      order: [[orderKey, order]],
    });
  }
  async findAllCandidatesWithoutPagination(
    where: any,
    attributes: Array<string> | null,
    role: string,
  ) {
    return Candidates.findAll({
      where: {
        ...where,
      },
      attributes: getResourceProjectionAttributesAccordingToRole(
        candidateAttributes,
        attributes,
        role,
      ),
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
    // console.log({candidateID,status,email});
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

  async addDateOfJoiningInCandidate(
    candidateID: number,
    dateOfJoining: DateOnlyDataType,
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
    return !updatedRows[0] ? false : updatedRows[0];
  }
}

// export default  CandidateRepository();
