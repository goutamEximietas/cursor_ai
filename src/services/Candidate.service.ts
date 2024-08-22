// import { v4 as uuidv4 } from 'uuid';
import UserRepository from '../database/repositories/UserRepository';
import { ICandidates } from '../database/models/Candidates.models';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import { MIGRATOR_USER_EMAIL, roles } from '../utils/constants.utils';
import { Op, Sequelize } from 'sequelize';
// const dbDetails = require("../../models/index.js")
// const sequelize=dbDetails.sequelize;
// import { InteviewRepository } from '../database/repositories/InterviewRepository';

class CandidateService {
  private repository: CandidateRepository = new CandidateRepository();
  private userRepository: UserRepository = new UserRepository();
  // private interviewRepository: InteviewRepository = new InteviewRepository();

  //Create candidate
  async createCandidate({
    name,
    email,
    phone,
    permanentLocation,
    currentLocation,
    skills,
    currentCTC,
    expectedCTC,
    noticePeriod,
    experience,
    resumeFileKey,
    createdBy,
    updatedBy,
    requisitions,
    candidateStatus,
    currentApplicationStatus,
    source,
    recruiterRemark,
  }: ICandidates) {
    try {
      const newCandidate: ICandidates = {
        name,
        email,
        phone,
        permanentLocation,
        currentLocation,
        skills,
        currentCTC,
        expectedCTC,
        noticePeriod,
        experience,
        resumeFileKey,
        createdBy,
        updatedBy,
        candidateStatus,
        requisitions,
        currentApplicationStatus,
        source,
        recruiterRemark,
      };
      const userDetails = await this.userRepository.readById(
        (newCandidate as any).createdBy,
      );
      if (
        ![roles.HR_RECRUITER, roles.ADMIN].includes(userDetails?.role as string)
      ) {
        throw {
          statusCode: 401,
          message: 'You are not authorized to create an applicant profile',
        };
      }
      const isExistingData = await this.repository.readByEmailPhone(
        email as string,
        phone?.number as string,
      );
      if (isExistingData) {
        throw {
          statusCode: 409,
          message: 'Candidate with the same email or phone exists',
        };
      }
      return await this.repository.create(newCandidate);
    } catch (error: any) {
      if (error?.name === 'SequelizeUniqueConstraintError') {
        throw {
          statusCode: 409,
          message: 'Candidate with the same email or phone exists',
        };
      }
      throw error;
    }
  }
  async createCandidateWithTransaction(
    {
      name,
      email,
      phone,
      permanentLocation,
      currentLocation,
      skills,
      currentCTC,
      expectedCTC,
      noticePeriod,
      experience,
      resumeFileKey,
      createdBy,
      updatedBy,
      requisitions,
      candidateStatus,
      currentApplicationStatus,
      source,
      recruiterRemark,
    }: ICandidates,
    transaction: any,
  ) {
    try {
      const newCandidate: ICandidates = {
        name,
        email,
        phone,
        permanentLocation,
        currentLocation,
        skills,
        currentCTC,
        expectedCTC,
        noticePeriod,
        experience,
        resumeFileKey,
        createdBy,
        updatedBy,
        candidateStatus,
        requisitions,
        currentApplicationStatus,
        source,
        recruiterRemark,
      };
      const userDetails = await this.userRepository.readById(
        (newCandidate as any).createdBy,
      );
      // console.log({userDetails})
      if (
        ![
          roles.HR_RECRUITER,
          roles.BU_OWNER,
          roles.HEAD_HR,
          roles.FINANCE,
          roles.ADMIN,
        ].includes(userDetails?.role as string)
      ) {
        throw {
          statusCode: 401,
          message: 'You are not authorized to create an applicant profile',
        };
      }
      const isExistingData = await this.repository.readByEmailPhone(
        email as string,
        phone?.number as string,
      );
      if (isExistingData) {
        throw {
          statusCode: 409,
          message: 'Candidate with the same email or phone exists',
        };
      }

      return await this.repository.createWithTransaction(
        newCandidate,
        transaction,
      );
    } catch (error: any) {
      if (error?.name === 'SequelizeUniqueConstraintError') {
        throw {
          statusCode: 409,
          message: 'Candidate with the same email or phone exists',
        };
      }
      throw error;
    }
  }
  async getCandidateDetailsByEmailPhone(input: string) {
    try {
      const details = await this.repository.readByEmailPhone(input, input);
      return details;
    } catch (error: any) {
      throw error;
    }
  }
  //logic for getting the details of the individual candidate

  async getCandidateDetails(candidateID: string) {
    try {
      const candidateDetails = await this.repository.readById(candidateID);
      return candidateDetails;
    } catch (error: any) {
      throw error; // Rethrow the custom error
    }
  }

  //getting all the candidates
  async getCandidates(
    page: number = 0,
    pageSize: number = 10,
    filters: Record<string, any> = {},
  ): Promise<any> {
    try {
      const startIndex = page * pageSize;
      const endIndex = startIndex + pageSize;

      if (startIndex < 0 || endIndex <= 0 || isNaN(page) || isNaN(pageSize)) {
        return [];
      }

      const candidateArray = await this.repository.read();

      if (!candidateArray || candidateArray.length === 0) {
        return { data: [], totalNumberOfCandidates: 0 };
      }

      // Apply filtering
      const filteredCandidates = candidateArray.filter((candidate) => {
        return Object.entries(filters).every(([key, value]) => {
          if (key === 'minExperience') {
            return (candidate.experience as any) >= value;
          } else if (key === 'maxExperience') {
            return (candidate.experience as any) <= value;
          } else if (key === 'noticePeriod') {
            return (candidate.noticePeriod as any) >= value; //to show the candidates having notice period greater than the inputted value
          } else if (key === 'skills') {
            const skillsArray = JSON.parse(value);
            return skillsArray.every((skill: string) =>
              (candidate.skills as string[]).includes(skill),
            );
          } else {
            return candidate[key as keyof typeof candidate] === value;
          }
        });
      });
      const totalNumberOfCandidates = candidateArray.length;
      const data = filteredCandidates.slice(startIndex, endIndex);

      return { data, totalNumberOfCandidates };
    } catch (error: any) {
      throw error;
    }
  }

  //update candidate details
  async updateCandidate(
    candidateID: string,
    updatedFields: Partial<ICandidates>,
  ) {
    try {
      const userDetails = await this.userRepository.readById(
        (updatedFields as any).updatedBy,
      );
      if (
        ![
          roles.HR_RECRUITER,
          roles?.BU_OWNER,
          roles?.HEAD_HR,
          roles.ADMIN,
        ].includes(userDetails?.role as string)
      ) {
        throw {
          statusCode: 401,
          message: 'You are not authorized to update an applicant profile',
        };
      }
      const candidate = await this.repository.readById(candidateID);
      if (!candidate) {
        throw {
          statusCode: 500,
          message: 'Candidate with this candidateID doesnot exist',
        };
      }
      const updatedCandidate = await this.repository.updateById(
        candidateID,
        updatedFields,
      );
      return updatedCandidate;
    } catch (error: any) {
      if (error?.name === 'SequelizeUniqueConstraintError') {
        throw {
          statusCode: 409,
          message: 'Candidate with the same email or phone exits',
        };
      }
      throw error;
    }
  }

  //delete
  async deleteCandidate(candidateID: string, updatedBy: string) {
    try {
      const userDetails = await this.userRepository.readById(updatedBy);
      if (
        ![roles.HR_RECRUITER, roles.ADMIN].includes(userDetails?.role ?? '')
      ) {
        throw {
          statusCode: 401,
          message: 'You are not authorized to delete an applicant profile',
        };
      }
      await this.repository.deleteById(candidateID);

      return 'Candidate deleted successfully';
    } catch (error: any) {
      throw error;
    }
  }

  async getCandidateAndApplications(
    candidateID: string,
    role: string,
    email: string,
  ) {
    try {
      const candidateDetails =
        await this.repository.getCandidatesAndApplications(
          candidateID,
          role,
          email,
        );
      if (candidateDetails) {
        candidateDetails.phone = candidateDetails?.phone as any;
        candidateDetails.resumeFileKey = candidateDetails?.resumeFileKey as any;
        return candidateDetails;
      }
    } catch (error: any) {
      throw error; // Rethrow the custom error
    }
  }

  async updateRequisitionsOfCandidate(
    candidateID: number,
    requisitionID: number,
    email: string,
  ) {
    //to add requisitionID in candidate and update status
    try {
      const candidateDetails = await this.repository.readById(candidateID);
      if (!candidateDetails) throw 'Candidate with this ID does not exist';
      const updatedCandidateDetails =
        await this.repository.updateStatusAndRequisitionsInCandidate(
          candidateID,
          requisitionID as any,
          email,
        );
      return updatedCandidateDetails;
    } catch (error) {
      throw error;
    }
  }
  async updateRequisitionStatusOfCandidateAsPending(
    candidateID: number,
    email: string,
  ) {
    try {
      const candidateDetails = await this.repository.readById(candidateID);
      if (!candidateDetails) throw 'Candidate with this ID does not exist';
      const updatedCandidateDetails =
        await this.repository.updateRequisitionStatusOfCandidateAsPending(
          candidateID,
          email,
        );
      return updatedCandidateDetails;
    } catch (error) {
      throw error;
    }
  }

  async updateCurrentApplicationStatusOfCandidate(
    candidateID: number,
    status: string,
    email: string,
    transaction: any,
  ) {
    const { updatedRowCount, updatedRows } =
      await this.repository.updateCurrentApplicationStatusOfCandidate(
        candidateID,
        status,
        email,
        transaction,
      );
    if (updatedRowCount !== 0) {
      return updatedRows[0] ? true : false;
    } else return false;
  }
  async updateCurrentApplicationStatusOfCandidateWithoutTransaction(
    candidateID: number,
    status: string,
    email: string,
  ) {
    const { updatedRowCount, updatedRows } =
      await this.repository.updateCurrentApplicationStatusOfCandidateWithoutTransaction(
        candidateID,
        status,
        email,
      );
    if (updatedRowCount !== 0) {
      return updatedRows[0] ? true : false;
    } else return false;
  }

  async getAllCandidates(
    page: number,
    pageSize: number,
    filters: Record<string, any> = {},
    searchQuery: any,
    attributes: string[],
    order: string,
    orderKey: string,
    role: string,
    email: string,
  ): Promise<any> {
    try {
      let paginatedData: ICandidates[] = [];

      let where: Record<string, any> = {};

      if (role === roles?.HR_RECRUITER) {
        where = {
          isCandidateValid: true,
          createdBy: email,
          ...filters,
        };
      } else {
        where = {
          isCandidateValid: true,
          ...filters,
        };
      }

      if (searchQuery) {
        const searchConditions = {
          [Op.or]: [
            { candidateID: parseInt(searchQuery, 10) || null },
            { name: { [Op.iLike]: `%${searchQuery}%` } },
            { email: { [Op.iLike]: `%${searchQuery}%` } },
            Sequelize.where(Sequelize.literal(`phone->>'number'`), {
              [Op.iLike]: `%${searchQuery}%`,
            }),
          ],
        };

        where = {
          [Op.and]: [where, searchConditions],
        };
      }

      if (page !== undefined && pageSize !== undefined) {
        const limit = pageSize;
        const offset = page * pageSize;

        paginatedData = await this.repository.findCandidatesWithWhereClause(
          limit,
          offset,
          where,
          attributes,
          order,
          orderKey,
          role,
        );
      } else {
        paginatedData =
          await this.repository.findAllCandidatesWithoutPagination(
            where,
            attributes,
            role,
          );
      }

      const totalNumberOfCandidates =
        await this.repository.countCandidatesWithWhereClause(where);

      return { data: paginatedData, totalNumberOfCandidates };
    } catch (error: any) {
      return [];
    }
  }
}

export default CandidateService;
