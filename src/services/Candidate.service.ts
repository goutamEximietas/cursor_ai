// import { v4 as uuidv4 } from 'uuid';
import { Op, Transaction } from 'sequelize';
import { conversationalRecruiterRemarkAttributes } from '../database/models/Application.models';
import { ICandidates } from '../database/models/Candidates.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import UserRepository from '../database/repositories/UserRepository';
import { candidateAttributes } from '../utils/allowedAttributes.utils';
import {
  BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION,
  BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_IN_GLOBAL_SEARCH,
  candidateStatus,
  HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_IN_GLOBAL_SEARCH,
  roles,
} from '../utils/constants.utils';
import { getResourceProjectionAttributesAccordingToRole } from '../utils/functions.utils';
import { IBusinessUnit } from 'database/models/BusinessUnit.models';
import { hash } from '../utils/encryption.utils';
class CandidateService {
  private repository: CandidateRepository = new CandidateRepository();
  private userRepository: UserRepository = new UserRepository();
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  private requisitionRepository: RequisitionRepository =
    new RequisitionRepository();
  async readByID(candidateID: number) {
    return JSON.parse(
      JSON.stringify(await this.repository.readById(candidateID)),
    );
  }
  //Create candidate
  async createCandidate({
    name,
    email,
    phone,
    preferredLocation,
    currentLocation,
    skills,
    currentCTC,
    expectedCTC,
    noticePeriod,
    experience,
    resumeFileKey,
    createdBy,
    updatedBy,
    owner,
    requisitions,
    candidateStatus,
    currentApplicationStatus,
    source,
    recruiterRemark,
    conversationalRecruiterRemark,
    countryCode,
    relevantExperience,
    referredBy,
    currentCompany,
  }: ICandidates) {
    try {
      const newCandidate: ICandidates = {
        name,
        email,
        phone,
        preferredLocation,
        currentLocation,
        skills,
        currentCTC,
        expectedCTC,
        noticePeriod,
        experience,
        resumeFileKey,
        createdBy,
        updatedBy,
        owner,
        candidateStatus,
        requisitions,
        currentApplicationStatus,
        source,
        recruiterRemark,
        conversationalRecruiterRemark,
        countryCode,
        relevantExperience,
        referredBy,
        currentCompany,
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
        phone as string,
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
      preferredLocation,
      currentLocation,
      skills,
      currentCTC,
      expectedCTC,
      noticePeriod,
      experience,
      resumeFileKey,
      createdBy,
      updatedBy,
      owner,
      requisitions,
      candidateStatus,
      currentApplicationStatus,
      source,
      recruiterRemark,
      conversationalRecruiterRemark,
      countryCode,
      relevantExperience,
      referredBy,
      currentCompany,
      tags,
      degree,
      specialization,
    }: ICandidates,
    transaction: any,
  ) {
    try {
      const newCandidate: ICandidates = {
        name,
        email,
        phone,
        preferredLocation,
        currentLocation,
        skills,
        currentCTC,
        expectedCTC,
        noticePeriod,
        experience,
        resumeFileKey,
        createdBy,
        updatedBy,
        owner,
        candidateStatus,
        requisitions,
        currentApplicationStatus,
        source,
        recruiterRemark,
        conversationalRecruiterRemark,
        countryCode,
        relevantExperience,
        referredBy,
        currentCompany,
        tags,
        degree,
        specialization,
      };
      const userDetails = await this.userRepository.readById(
        (newCandidate as any).createdBy,
      );
      if (
        ![
          roles.HR_RECRUITER,
          roles.BU_OWNER,
          roles.HEAD_HR,
          roles.FINANCE,
          roles.ADMIN,
          roles.BU_TA_HEAD,
        ].includes(userDetails?.role as string)
      ) {
        throw {
          statusCode: 401,
          message: 'You are not authorized to create an applicant profile',
        };
      }
      const isExistingData = await this.repository.readByEmailPhone(
        email as string,
        phone as string,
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

  async checkCandidateExistsByEmailWithTransaction(
    email: string,
    transaction: Transaction,
  ) {
    try {
      const details = await this.repository.readByEmailAndPhoneWithTransaction(
        email,
        null,
        transaction,
      );
      return details;
    } catch (error: any) {
      throw error;
    }
  }
  async checkCandidateExistsByPhoneWithTransaction(
    phone: string,
    transaction: Transaction,
  ) {
    try {
      const details = await this.repository.readByEmailAndPhoneWithTransaction(
        null,
        phone,
        transaction,
      );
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
    recruiterRemarkToAdd: conversationalRecruiterRemarkAttributes | null,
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
          roles.BU_TA_HEAD,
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
          message: 'Candidate with this candidateID does not exist',
        };
      }
      let updatedRecruiterRemarks = [
        ...(candidate?.conversationalRecruiterRemark ?? []),
      ];
      if (recruiterRemarkToAdd)
        updatedRecruiterRemarks.unshift(recruiterRemarkToAdd);

      const updatedCandidate = await this.repository.updateById(candidateID, {
        ...updatedFields,
        conversationalRecruiterRemark: updatedRecruiterRemarks,
      });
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
  async deleteCandidate(candidateID: string, email: string) {
    try {
      const userDetails = await this.userRepository.readById(email);
      if (
        ![roles.HR_RECRUITER, roles.ADMIN].includes(userDetails?.role ?? '')
      ) {
        throw {
          statusCode: 401,
          message: 'You are not authorized to delete an applicant profile',
        };
      }
      await this.repository.deleteById(
        candidateID,
        email,
        userDetails?.role ?? '',
      );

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

  async updateCandidateAndCurrentApplication(
    candidateID: number,
    updateCurrentApplication: boolean,
    updatedDetails: any,
    recruiterRemarkToAdd: conversationalRecruiterRemarkAttributes | null,
    transaction: Transaction,
  ) {
    try {
      const candidateDetails = JSON.parse(
        JSON.stringify(
          await this.repository.readByIdWithTransaction(
            candidateID,
            transaction,
          ),
        ),
      );
      if (!candidateDetails) {
        throw {
          statusCode: 500,
          message: 'Candidate with this ID does not exist',
        };
      }
      let updatedRecruiterRemarks = [
        ...(candidateDetails?.conversationalRecruiterRemark ?? []),
      ];
      if (recruiterRemarkToAdd)
        updatedRecruiterRemarks.unshift(recruiterRemarkToAdd);

      //update the candidate details
      const updatedCandidate = await this.repository.updateByIdWithTransaction(
        candidateID,
        {
          ...updatedDetails,
          conversationalRecruiterRemark: updatedRecruiterRemarks,
        },
        transaction,
      );
      if (!updatedCandidate) {
        throw { statusCode: 500, message: 'Unable to update candidate' };
      }
      if (
        candidateDetails?.candidateStatus === candidateStatus?.ACTIVE &&
        updateCurrentApplication
      ) {
        //update the current application
        const currentApplication =
          await this.applicationRepository.getActiveApplicationByCandidateIDWithTransaction(
            candidateID,
            transaction,
          );
        const applicationID = currentApplication?.applicationID ?? '';
        if (applicationID === (candidateDetails?.currentApplicationID ?? '')) {
          const updateApplication =
            await this.applicationRepository.updateApplicationWithTransaction(
              applicationID,
              {
                ...updatedDetails,
                conversationalRecruiterRemark: updatedRecruiterRemarks,
              },
              transaction,
            );
          if (!updateApplication) {
            throw { statusCode: 500, message: 'Unable to update candidate' };
          }
        } else {
          throw { statusCode: 500, message: 'Unable to update application' };
        }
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
    const { updatedRowCount, updatedRows } =
      await this.repository.updateCurrentApplicationStatusOfCandidateOnAbscondWithoutTransaction(
        {
          candidateID,
          status,
          email,
          abscondReason,
        },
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
      let totalNumberOfCandidates = 0;
      let where: Record<string, any> = {};

      if (role === roles?.HR_RECRUITER) {
        const allReportees: string[] =
          await this.userRepository.getAllReportees(email);
        if (allReportees.length > 0) {
          where = {
            isCandidateValid: true,
            owner: { [Op.in]: [...allReportees, email] },
            ...filters,
          };
        } else {
          where = {
            isCandidateValid: true,
            owner: email,
            ...filters,
          };
        }
      } else if (role === roles.BU_TA_HEAD) {
        const businessUnitDataArray: IBusinessUnit[] =
          await this.requisitionRepository.getBusinessUnitsForTaHead(email);
        const assingedBusinessUnitsForTaHead = businessUnitDataArray.map(
          (item) => item.businessUnit,
        );
        const filteredConditions = {
          isCandidateValid: true,
          ...filters,
        };
        where = {
          [Op.and]: [
            filteredConditions,
            {
              [Op.or]: [
                { owner: email },
                {
                  [Op.or]: [
                    {
                      businessUnit: { [Op.in]: assingedBusinessUnitsForTaHead },
                    },
                    { businessUnit: null },
                  ],
                },
              ],
            },
          ],
        };
      } else {
        where = {
          isCandidateValid: true,
          ...filters,
        };
      }

      if (searchQuery) {
        const hashedValue = hash(searchQuery);
        const searchConditions = {
          [Op.or]: [
            { candidateID: parseInt(searchQuery, 10) || null },
            { name: { [Op.iLike]: `%${searchQuery}%` } },
            { emailHash: hashedValue },
            { phoneHash: hashedValue },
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
          email,
        );
        totalNumberOfCandidates =
          await this.repository.countCandidatesWithWhereClause(where);
      } else {
        paginatedData = [];
        totalNumberOfCandidates = 0;
      }

      return { data: paginatedData, totalNumberOfCandidates };
    } catch (error: any) {
      return [];
    }
  }
  /**
   * This is used for multiple candidate
   * @param previousOwnerEmail string
   * @param newOwnerEmail string
   * @param transaction Transaction
   * @returns
   */
  async updateAssigneeOfCandidatesAndApplications(
    previousOwnerEmail: string,
    newOwnerEmail: string,
    transaction: Transaction,
  ): Promise<any> {
    try {
      if (!previousOwnerEmail || !newOwnerEmail) {
        throw {
          statusCode: 400,
          code: 'CS-UAOCAA-1',
          message:
            'Previous assignee email or new assignee email is missing in body',
        };
      }

      let findNewAssigneeEmailRole =
        await this.userRepository.readById(newOwnerEmail);
      if (!findNewAssigneeEmailRole) {
        throw {
          statusCode: 400,
          code: 'CS-UAOCAA-2',
          message: 'New owner email is does not exist',
        };
      }

      if (
        ![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(
          findNewAssigneeEmailRole?.role ?? '',
        )
      ) {
        throw {
          statusCode: 400,
          code: 'CS-UAOCAA-3',
          message: 'New owner email is not of a recruiter/ta head',
        };
      }
      const updateCandidateAndApplicationResponse =
        await this.repository.updateCandidateAndApplicationAssigneeWithTransaction(
          previousOwnerEmail,
          newOwnerEmail,
          transaction,
        );
      return updateCandidateAndApplicationResponse;
    } catch (error: any) {
      throw error;
    }
  }

  //Single candidate update
  async updateAssigneeOfCandidateAndApplications(
    candidateID: string,
    newOwnerEmail: string,
    transaction: Transaction,
  ): Promise<any> {
    try {
      if (!candidateID || !newOwnerEmail) {
        throw {
          statusCode: 400,
          code: 'CS-UAO-CAAS-1',
          message:
            'Previous assignee email or new assignee email is missing in body',
        };
      }

      let findNewAssigneeEmailRole =
        await this.userRepository.readById(newOwnerEmail);
      if (!findNewAssigneeEmailRole) {
        throw {
          statusCode: 400,
          code: 'CS-UAO-CAAS-2',
          message: 'New owner email is does not exist',
        };
      }

      if (
        ![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(
          findNewAssigneeEmailRole.role,
        )
      ) {
        throw {
          statusCode: 400,
          code: 'CS-UAO-CAAS-3',
          message:
            'New owner email is does is not of a recruiter or BU TA Head',
        };
      }
      const updateCandidateAndApplicationResponse =
        await this.repository.updateSingleCandidateOwnership(
          candidateID,
          newOwnerEmail,
          transaction,
        );
      return updateCandidateAndApplicationResponse;
    } catch (error: any) {
      throw error;
    }
  }
  public async globalSearch(searchQuery: string, email: string, role: string) {
    if ([roles.PANELIST, roles.REPORT_VIEWER].includes(role)) {
      return [];
    }
    const hashedValue = hash(searchQuery);
    const whereClause = {
      isCandidateValid: true,
      [Op.or]: [
        !isNaN(parseInt(searchQuery)) && {
          candidateID: { [Op.eq]: parseInt(searchQuery) },
        },
        { name: { [Op.iLike]: `%${searchQuery}%` } },
        { emailHash: hashedValue },
        { phoneHash: hashedValue },
      ].filter(Boolean),
    };

    let updatedWhereCondition = {};
    if (![roles.HR_RECRUITER, roles.BU_TA_HEAD].includes(role)) {
      updatedWhereCondition = {
        where: {
          ...whereClause,
        },
        attributes: [
          ...getResourceProjectionAttributesAccordingToRole(
            candidateAttributes,
            [
              'candidateID',
              'name',
              'email',
              'phone',
              'currentApplicationStatus',
              'candidateStatus',
              'owner',
              'createdBy',
              'isTechnicalHold',
              'offerStatus',
              'updatedAt',
            ],
            role,
          ),
          ...(await this.userRepository.getHiringManagerViewCtcAccess(email)),
        ],
        // attributes: getResourceProjectionAttributesAccordingToRole(
        //   candidateAttributes,
        //   [
        //     'candidateID',
        //     'name',
        //     'email',
        //     'phone',
        //     'currentApplicationStatus',
        //     'candidateStatus',
        //     'owner',
        //     'createdBy',
        //     'isTechnicalHold',
        //     'offerStatus',
        //     'updatedAt',
        //   ],
        //   role,
        // ),
      };
    } else {
      if (role === roles.HR_RECRUITER) {
        updatedWhereCondition = {
          where: {
            ...whereClause,
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              candidateAttributes,
              [
                'candidateID',
                'name',
                // 'email',
                // 'phone',
                // 'currentApplicationStatus',
                // 'candidateStatus',
                'owner',
                'createdBy',
                // 'isTechnicalHold',
                // 'offerStatus',
                'updatedAt',
              ],
              roles.HR_RECRUITER,
            ),
            ...HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_IN_GLOBAL_SEARCH,
          ],
          replacements: {
            userEmail: email,
          },
        };
      } else {
        const assignedBusinessUnit =
          await this.requisitionRepository.getAssignedBusinessUnitsNameForTaHead(
            email,
          );
        updatedWhereCondition = {
          where: {
            ...whereClause,
          },
          attributes: [
            ...getResourceProjectionAttributesAccordingToRole(
              candidateAttributes,
              [
                'candidateID',
                'name',
                // 'email',
                // 'phone',
                // 'currentApplicationStatus',
                // 'candidateStatus',
                'owner',
                'createdBy',
                // 'isTechnicalHold',
                // 'offerStatus',
                'updatedAt',
              ],
              roles.BU_TA_HEAD,
            ),
            ...BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_IN_GLOBAL_SEARCH(
              assignedBusinessUnit as string[],
            ),
          ],
          replacements: {
            userEmail: email,
            businessUnit: assignedBusinessUnit,
          },
        };
      }
    }

    return JSON.parse(
      JSON.stringify(
        await this.repository.getCandidateGlobalSearch(updatedWhereCondition),
      ),
    );
  }
  public async updateBusinessUnitAndVerticalInCandidateWithTransaction(
    candidateID: number,
    businessUnit: string | null,
    vertical: string | null,
    email: string,
    transaction: Transaction,
  ) {
    const response =
      await this.repository.updateBusinessUnitAndVerticalInCandidateWithTransaction(
        candidateID,
        businessUnit,
        vertical,
        email,
        transaction,
      );
    return response;
  }
  public async updateBusinessUnitAndVerticalInCandidate(
    candidateID: number,
    businessUnit: string | null,
    vertical: string | null,
    email: string,
  ) {
    const response =
      await this.repository.updateBusinessUnitAndVerticalInCandidate(
        candidateID,
        businessUnit,
        vertical,
        email,
      );
    return response;
  }
  public updateOfferStatusToOne(candidateID: string | number, email: string) {
    return this.repository.updateOfferStatusToOne(candidateID, email);
  }

  public updateOfferStatusMessagesToEmptyArray(
    candidateID: string | number,
    email: string,
  ) {
    return this.repository.updateOfferStatusMessagesToEmptyArray(
      candidateID,
      email,
    );
  }
  public updateOfferStatusToNull(candidateID: string | number, email: string) {
    return this.repository.updateOfferStatusToNull(candidateID, email);
  }

  async updateRequisitionStatusOfCandidateAsActive(
    candidateID: number,
    email: string,
  ) {
    try {
      const candidateDetails = await this.repository.readById(candidateID);
      if (!candidateDetails) throw 'Candidate with this ID does not exist';
      const updatedCandidateDetails =
        await this.repository.updateRequisitionStatusOfCandidateAsActive(
          candidateID,
          email,
        );
      return updatedCandidateDetails;
    } catch (error) {
      throw error;
    }
  }
  async updateCurrentApplicationIdOfCandidate(
    candidateID: number,
    currentApplicationID: number,
    email: string,
  ) {
    return await this.repository.updateCurrentApplicationIdOfCandidate(
      candidateID,
      currentApplicationID,
      email,
    );
  }
  async updateCurrentApplicationIdOfCandidateWithTransaction(
    candidateID: number,
    currentApplicationID: number,
    email: string,
    transaction: Transaction,
  ) {
    return await this.repository.updateCurrentApplicationIdOfCandidateWithTransaction(
      candidateID,
      currentApplicationID,
      email,
      transaction,
    );
  }
  async updateCandidateAndApplicationRemarks(
    candidateID: number,
    recruiterRemark: string,
    email: string,
    role: string,
    transaction: Transaction,
  ) {
    if (
      ![
        roles.ADMIN,
        roles.BU_TA_HEAD,
        roles.HEAD_HR,
        roles.HR_RECRUITER,
        roles.BU_OWNER,
        roles.FINANCE,
        roles.HIRING_MANAGER,
      ].includes(role)
    ) {
      throw {
        statusCode: 401,
        message: 'You are not authorized to update an applicant profile',
      };
    }
    const candidateDetails = await this.repository.readById(candidateID);
    if (!candidateDetails)
      throw new Error('Candidate with this ID does not exist');

    let updatedRecruiterRemarks = [
      ...(candidateDetails?.conversationalRecruiterRemark ?? []),
    ];

    updatedRecruiterRemarks.unshift({
      message: recruiterRemark,
      createdBy: email,
      timeStamp: new Date().toISOString(),
    });

    let updatedCandidate = null;
    if (candidateDetails?.candidateStatus === candidateStatus?.ACTIVE) {
      const currentApplicationID =
        candidateDetails?.currentApplicationID ?? null;
      if (!currentApplicationID) {
        throw {
          statusCode: 500,
          message: 'Current application ID is not available',
        };
      }
      //update the data in candidate
      updatedCandidate = await this.repository.updateRecruiterRemarks(
        candidateID,
        recruiterRemark,
        updatedRecruiterRemarks,
        email,
        transaction,
      );
      //update the remarks in current application
      await this.applicationRepository.updateRecruiterRemarks(
        currentApplicationID,
        recruiterRemark,
        updatedRecruiterRemarks,
        email,
        transaction,
      );
    } else {
      //update the recruiter remarks and conversational recruiterRemarks in candidate only
      updatedCandidate = await this.repository.updateRecruiterRemarks(
        candidateID,
        recruiterRemark,
        updatedRecruiterRemarks,
        email,
        transaction,
      );
    }

    return updatedCandidate;
  }
  async getAllCandidatesForResumeSearch() {
    return await this.repository.getAllCandidatesForResumeSearch();
  }
  async getAllCandidatesForResumeSearchWithUpdatedDate(updatedAt: Date) {
    return await this.repository.getAllCandidatesForResumeSearchWithUpdatedDate(
      updatedAt,
    );
  }
}

export default CandidateService;
