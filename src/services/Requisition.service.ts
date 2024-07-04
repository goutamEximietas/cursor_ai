import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { IRequisition } from '../database/models/Requisition.models';
import {
  approvalStatus,
  requisitionStatus,
  roles,
} from '../utils/constants.utils';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import { Op } from 'sequelize';
import UserRepository from '../database/repositories/UserRepository';
import { UserAttributes } from 'database/models/User.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import { statusSchema } from 'validations/requisition.validations';
import InterviewService from './Interview.service';
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();
  private userRepository: UserRepository = new UserRepository();
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  private candidateRepository: CandidateRepository = new CandidateRepository();
  private interviewService = new InterviewService();

  public getRequisitionById(
    requisitionID: string,
  ): Promise<IRequisition | undefined> {
    return this.repository.readById(requisitionID);
  }
  public getRequisitionByIdForIndividualRoles(
    requisitionID: string,
    role: string,
    userEmail: string,
  ): Promise<IRequisition | undefined> {
    return this.repository.readByIdAndRole(requisitionID, role, userEmail);
  }
  public async updateStatus(
    requisitionID: string,
    status: 'APPROVED' | 'REJECTED',
    role: string,
    email: string,
    message: string,
  ): Promise<string | IRequisition | undefined> {
    const requisitionToUpdate = await this.repository.readById(requisitionID);
    if (!requisitionToUpdate) {
      return undefined;
    }
    const businessUnit = requisitionToUpdate?.businessUnit ?? '';
    const buDetails = await this.getEmailAndNameOfBU(businessUnit);
    const { email: buEmail } = buDetails as UserAttributes;

    // console.log({requisitionToUpdate})
    if (requisitionToUpdate.requisitionStatus === requisitionStatus.CANCELLED) {
      return Promise.resolve('Requisition is already cancelled');
    }
    if (status === approvalStatus.REJECTED) {
      if (role === roles.HEAD_HR) {
        requisitionToUpdate.rejectionMessage = {
          ...requisitionToUpdate.rejectionMessage,
          hr: message,
        };
      } else if (role === roles.FINANCE) {
        requisitionToUpdate.rejectionMessage = {
          ...requisitionToUpdate.rejectionMessage,
          finance: message,
        };
      } else if (role === roles.BU_OWNER) {
        const data: IBusinessUnit[] =
          await this.repository.getBusinessUnits(email);
        const businessUnits = data.map((item) => item.businessUnit); //getting an array of businessUnits
        if (businessUnits.includes(requisitionToUpdate.businessUnit)) {
          //checking if the requisition's business unit is in businessUnits of BU_OWNER
          requisitionToUpdate.rejectionMessage = {
            ...requisitionToUpdate.rejectionMessage,
            bu: message,
          };
        }
      }
    }
    if (role === roles.HEAD_HR) {
      if (requisitionToUpdate.hrApprovalStatus === approvalStatus.PENDING) {
        requisitionToUpdate.hrApprovalStatus = status;
        if (buEmail === email) {
          requisitionToUpdate.buApprovalStatus = status;
        }
      } else {
        return Promise.resolve('HR has already updated the status');
      }
    } else if (role === roles.BU_OWNER) {
      if (requisitionToUpdate.buApprovalStatus === approvalStatus.PENDING) {
        requisitionToUpdate.buApprovalStatus = status;
      } else {
        return Promise.resolve('BU has already updated the status');
      }
    } else if (role === roles.FINANCE) {
      if (
        requisitionToUpdate.financeApprovalStatus === approvalStatus.PENDING
      ) {
        requisitionToUpdate.financeApprovalStatus = status;
        if (buEmail === email) {
          requisitionToUpdate.buApprovalStatus = status;
        }
      } else {
        return Promise.resolve('FINANCE has already updated the status');
      }
    } else if (role === roles.BU_OWNER) {
      const data: IBusinessUnit[] =
        await this.repository.getBusinessUnits(email);
      const businessUnits = data.map((item) => item.businessUnit);
      if (businessUnits.includes(requisitionToUpdate.businessUnit)) {
        if (requisitionToUpdate.buApprovalStatus === approvalStatus.PENDING) {
          requisitionToUpdate.buApprovalStatus = status;
        } else {
          return Promise.resolve('BU has already updated the status');
        }
      }
    }
    requisitionToUpdate.updatedBy = email;
    requisitionToUpdate.updatedAt = new Date();
    const statusArray = [];
    statusArray.push(requisitionToUpdate.hrApprovalStatus);
    statusArray.push(requisitionToUpdate.buApprovalStatus);
    statusArray.push(requisitionToUpdate.financeApprovalStatus);
    if (statusArray.includes('REJECTED')) {
      requisitionToUpdate.requisitionStatus = approvalStatus.REJECTED as any;
    } else if (statusArray.includes('PENDING')) {
      return this.repository.update(requisitionToUpdate);
    } else {
      // requisitionToUpdate.requisitionStatus = approvalStatus.APPROVED as any;
      requisitionToUpdate.requisitionStatus = requisitionStatus.ACTIVE as any;
    }
    return this.repository.update(requisitionToUpdate);
  }

  public async closedStatus(
    requisitionID: string,
    status: string,
  ): Promise<string | IRequisition | undefined> {
    return this.repository.closedStatus(requisitionID, status);
  }

  // public async getRequisitionsByRole(role: string, email: string, page: number, pageSize: number, filter: Record<string, any> = {}, searchQuery: string,attributes:string[]): Promise<IRequisition[]> { //role is the role of user who is signing in such as HIRING_MANAGER and HR_RECRUITER only
  //   // return this.repository.readByRole(role, email, page, pageSize);
  //   try {
  //     let paginatedData: IRequisition[] = [];
  //     if ((!page || !pageSize)) {
  //       // let allData: IRequisition[] = [];
  //       let where = {}
  //       if ((role === roles.HEAD_HR) || (role === roles.FINANCE)) {
  //         where = {
  //           // hrRecruiter: email,
  //           isRequisitionDeleted: false,
  //         };
  //         if (searchQuery) {
  //           where = {
  //             [Op.and]: [
  //               { ...where },
  //               {
  //                 [Op.or]: [
  //                   { businessUnit: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { requisitionID: parseInt(searchQuery, 10) || null },
  //                   // { requisitionStatus: searchQuery.toUpperCase() },
  //                   { hiringManager: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { title: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { grade: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { createdBy: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { band: { [Op.iLike]: `%${searchQuery}%` } },
  //                 ]
  //               }
  //             ]
  //           };
  //         }
  //       } else if (role === roles.BU_OWNER) {
  //         const data: IBusinessUnit[] =
  //           await this.repository.getBusinessUnits(email);
  //         const businessUnits = data.map((item) => item.businessUnit);
  //         where = {
  //           isRequisitionDeleted: false,
  //           [Op.or]: [
  //             {
  //               '$requisition.hiringManager$': email
  //             },
  //             {
  //               '$requisition.businessUnit$': {
  //                 [Op.in]: businessUnits
  //               }
  //             }
  //           ]
  //         };
  //         if (searchQuery) {
  //           if (searchQuery) {
  //             where = {
  //               [Op.and]: [
  //                 { ...where },
  //                 {
  //                   [Op.or]: [
  //                     { businessUnit: { [Op.iLike]: `%${searchQuery}%` } },
  //                     { requisitionID: parseInt(searchQuery, 10) || null },
  //                     // { requisitionStatus: searchQuery.toUpperCase() },
  //                     { hiringManager: { [Op.iLike]: `%${searchQuery}%` } },
  //                     { title: { [Op.iLike]: `%${searchQuery}%` } },
  //                     { grade: { [Op.iLike]: `%${searchQuery}%` } },
  //                     { createdBy: { [Op.iLike]: `%${searchQuery}%` } },
  //                     { band: { [Op.iLike]: `%${searchQuery}%` } },
  //                   ]
  //                 }
  //               ]
  //             };
  //           }
  //         }

  //         paginatedData = await this.repository.findAllWithoutPagination(where,attributes);
  //       }
  //       else if (role === roles.HIRING_MANAGER) {
  //         where = {
  //           hiringManager: email,
  //           isRequisitionDeleted: false,
  //         };
  //         if (searchQuery) {
  //           where = {
  //             [Op.and]: [
  //               { ...where },
  //               {
  //                 [Op.or]: [
  //                   { businessUnit: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { requisitionID: parseInt(searchQuery, 10) || null },
  //                   // { requisitionStatus: searchQuery.toUpperCase() },
  //                   { hiringManager: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { title: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { grade: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { createdBy: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { band: { [Op.iLike]: `%${searchQuery}%` } },
  //                 ]
  //               }
  //             ]
  //           };
  //         }

  //       } else {
  //         where = {
  //           [Op.or]: [
  //             { createdBy: email },
  //             { hrRecruiters: { [Op.contains]: [email] } }
  //           ],
  //           isRequisitionDeleted: false,
  //         };
  //         if (searchQuery) {
  //           where = {
  //             [Op.and]: [
  //               { ...where },
  //               {
  //                 [Op.or]: [
  //                   { businessUnit: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { requisitionID: parseInt(searchQuery, 10) || null },
  //                   // { requisitionStatus: searchQuery.toUpperCase() },
  //                   { hiringManager: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { title: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { grade: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { createdBy: { [Op.iLike]: `%${searchQuery}%` } },
  //                   { band: { [Op.iLike]: `%${searchQuery}%` } },
  //                 ]
  //               }
  //             ]
  //           };
  //         }
  //       }
  //       paginatedData = await this.repository.findAllWithoutPagination(where,attributes);

  //       // return allData;
  //     }
  //     else {
  //       let where = {};
  //       const offset = (page) * pageSize;
  //       if (role === roles.HR_RECRUITER) {
  //         where = {
  //           [Op.and]: [
  //             { isRequisitionDeleted: false },
  //             {
  //               [Op.or]: [
  //                 { createdBy: email },
  //                 { hrRecruiters: { [Op.contains]: [email] } }
  //               ],
  //             },
  //             filter
  //           ],
  //         };

  //       }
  //       else if (role === roles.HIRING_MANAGER) {

  //         where = {
  //           [Op.and]: [
  //             { isRequisitionDeleted: false },
  //             { hiringManager: email },
  //             filter
  //           ],
  //         };

  //       } else if (role === roles.HEAD_HR) {

  //         where = {
  //           [Op.and]: [
  //             { isRequisitionDeleted: false },
  //             filter
  //           ],
  //         };

  //       } else if (roles.FINANCE === role) {

  //         where = {
  //           [Op.and]: [
  //             { isRequisitionDeleted: false },
  //             filter
  //           ],
  //         };

  //       } else if (role === roles.BU_OWNER) {
  //         const data: IBusinessUnit[] =
  //           await this.repository.getBusinessUnits(email);
  //         const businessUnits = data.map((item) => item.businessUnit);
  //         where = {
  //           [Op.and]: [
  //             { isRequisitionDeleted: false },
  //             {
  //               [Op.or]: [
  //                 {
  //                   '$Requisition.hiringManager$': email
  //               },
  //                 {
  //                   '$Requisition.businessUnit$': {
  //                     [Op.in]: businessUnits
  //                   }
  //                 }
  //               ]
  //             },
  //             filter
  //           ],
  //         };

  //       }
  //       paginatedData = await this.repository.findRequisitionWithWhereClause(
  //         pageSize,
  //         offset,
  //         where,
  //         attributes
  //       );
  //     }

  //     return paginatedData;
  //   } catch (err) {
  //     return [];
  //   }
  // }

  public async getRequisitionsByRole(
    role: string,
    email: string,
    page: number,
    pageSize: number,
    filter: Record<string, any> = {},
    searchQuery: string,
    attributes: string[],
  ): Promise<IRequisition[]> {
    try {
      // console.log({ role, email, page, pageSize, filter, searchQuery, attributes })
      let paginatedData: IRequisition[] = [];

      const buildSearchQueryWhereClause = () => {
        return {
          [Op.or]: [
            { businessUnit: { [Op.iLike]: `%${searchQuery}%` } },
            { requisitionID: parseInt(searchQuery, 10) || null },
            { hiringManager: { [Op.iLike]: `%${searchQuery}%` } },
            { title: { [Op.iLike]: `%${searchQuery}%` } },
            { grade: { [Op.iLike]: `%${searchQuery}%` } },
            { createdBy: { [Op.iLike]: `%${searchQuery}%` } },
            { band: { [Op.iLike]: `%${searchQuery}%` } },
          ],
        };
      };

      const constructWhereClause = async () => {
        let where: Record<string, any> = {
          isRequisitionDeleted: false,
          ...filter,
        };

        switch (role) {
          case roles.HEAD_HR:
          case roles.FINANCE:
            if (searchQuery) {
              where = {
                [Op.and]: [where, buildSearchQueryWhereClause()],
              };
            }
            break;

          case roles.BU_OWNER:
            const data: IBusinessUnit[] =
              await this.repository.getBusinessUnits(email);
            const businessUnits = data.map((item) => item.businessUnit);
            where = {
              [Op.and]: [
                where,
                {
                  [Op.or]: [
                    {
                      '$Requisition.hiringManager$': email,
                    },
                    {
                      '$Requisition.businessUnit$': {
                        [Op.in]: businessUnits,
                      },
                    },
                  ],
                },
              ],
            };
            if (searchQuery) {
              where = {
                [Op.and]: [where, buildSearchQueryWhereClause()],
              };
            }
            break;

          case roles.HIRING_MANAGER:
            where = {
              [Op.and]: [where, { hiringManager: email }],
            };
            if (searchQuery) {
              where = {
                [Op.and]: [where, buildSearchQueryWhereClause()],
              };
            }
            break;

          default: //for HR_RECRUITER
            where = {
              [Op.and]: [
                where,
                {
                  [Op.or]: [
                    { createdBy: email },
                    {
                      hrRecruiters: {
                        [Op.contains]: [email],
                      },
                    },
                  ],
                },
              ],
            };
            if (searchQuery) {
              where = {
                [Op.and]: [where, buildSearchQueryWhereClause()],
              };
            }
            break;
        }

        return where;
      };

      if (page !== undefined && pageSize !== undefined) {
        const offset = page * pageSize;
        const where = await constructWhereClause();
        paginatedData = await this.repository.findRequisitionWithWhereClause(
          pageSize,
          offset,
          where,
          attributes,
        );
      } else {
        const where = await constructWhereClause();
        paginatedData = await this.repository.findAllWithoutPagination(
          where,
          attributes,
        );
      }

      return paginatedData;
    } catch (err) {
      return [];
    }
  }

  public async getRequisitions(): Promise<IRequisition[]> {
    //role is the role of user who is signing in such as HIRING_MANAGER and HR_RECRUITER only
    return this.repository.findAll();
  }
  public async getRequisitionsByName(
    attributes: string[] | null,
  ): Promise<IRequisition[]> {
    //role is the role of user who is signing in such as HIRING_MANAGER and HR_RECRUITER only
    const where = {
      isRequisitionDeleted: false,
    };
    return this.repository.getRequisitionsByName(where, attributes);
  }

  public async create(
    requisitionObject: IRequisition,
    transaction: any,
  ): Promise<IRequisition> {
    return this.repository.createOne(requisitionObject, transaction);
  }
  public async deleteByID(
    requisitionID: string,
    email: string,
  ): Promise<IRequisition | string> {
    return this.repository.deleteByID(requisitionID, email);
  }

  public async updateByID(
    requisitionID: string,
    requisitionObject: IRequisition,
    email: string,
    transaction: any,
  ): Promise<IRequisition | string> {
    return this.repository.updateByID(
      requisitionID,
      requisitionObject,
      email,
      transaction,
    );
  }

  public async updateAllByID(
    requisitionID: string,
    requisitionObject: IRequisition,
    transaction: any,
    //email: string,
  ): Promise<IRequisition | string> {
    const data = await this.getRequisitionById(requisitionID);
    let updatedData = {};
    if (
      data?.hrApprovalStatus === approvalStatus.PENDING &&
      data?.buApprovalStatus === approvalStatus.PENDING &&
      data?.financeApprovalStatus === approvalStatus.PENDING
    ) {
      updatedData = await this.repository.updateAllByID(
        requisitionID,
        requisitionObject /*, email*/,
        transaction,
      );
    }
    return updatedData;
  }

  public async assignHrRecruiter(
    requisitionID: string,
    hrRecruiters: string[],
    email: string,
  ): Promise<IRequisition | string | undefined> {
    const requisitionToUpdate: IRequisition | undefined =
      await this.repository.readById(requisitionID);

    if (!requisitionToUpdate) {
      return undefined;
    }
    if (requisitionToUpdate?.hrApprovalStatus !== approvalStatus.APPROVED) {
      return 'Requisition is not yet approved by Head HR';
    }
    // console.log(requisitionToUpdate.dataValues)
    // if (requisitionToUpdate?.hrRecruiters) {
    //   // console.log(requisitionToUpdate.hrRecruiters)
    //   return "HR Recruiters already assigned"
    // }
    return this.repository.assignHrRecruiter(
      requisitionToUpdate,
      hrRecruiters,
      email,
    );
  }
  public async assignHrRecruiterOnApprovingRequisition(
    requisitionID: string,
    hrRecruiters: string[],
    email: string,
  ): Promise<IRequisition | string | undefined> {
    const requisitionToUpdate: IRequisition | undefined =
      await this.repository.readById(requisitionID);

    if (!requisitionToUpdate) {
      return undefined;
    }
    if (requisitionToUpdate?.hrRecruiters) {
      // console.log(requisitionToUpdate.hrRecruiters)
      return 'HR Recruiters already assigned';
    }
    return this.repository.assignHrRecruiterOnApprovingRequisition(
      requisitionToUpdate,
      hrRecruiters,
      email,
    );
  }
  public getDetails(role: string) {
    return this.userRepository.getEmailAndName(role);
  }

  public getEmailAndNameOfBU(bu: string) {
    return this.repository.getEmailAndNameOfBU(bu);
  }

  public getDetailsOfHiringManager(email: string) {
    return this.repository.getDetailsOfHiringManager(email);
  }

  public async getRequisitionDetails(requisitionID: string) {
    const requisitionDetails = await this.repository.readById(requisitionID);
    return requisitionDetails;
  }

  public async getBusinessUnitEmail(businessUnit: string) {
    return this.repository.getBusinessUnitEmail(businessUnit);
  }

  public async getNumberOfRequisitions(email: string, role: string) {
    if (role === roles.HIRING_MANAGER)
      return this.repository.getNumberOfRequisitionsForHiringManager(email);
    else if (role === roles.HEAD_HR || role === roles.FINANCE) {
      return this.repository.getNumberOfRequisitions();
    } else if (role === roles.BU_OWNER) {
      // const businessUnit:string = await this.repository.getBusinessUnit(email);
      // return this.repository.getNumberOfRequisitionsForBusinessUnit(businessUnit);
      const data: IBusinessUnit[] =
        await this.repository.getBusinessUnits(email);
      const businessUnits = data.map((item) => item.businessUnit);

      const where = {
        isRequisitionDeleted: false,
        businessUnit: {
          [Op.in]: businessUnits,
        },
      };
      return this.repository.getNumberOfRequisitionsForBusinessUnit(where);
    } else if (role === roles.HR_RECRUITER) {
      const where = {
        [Op.or]: [
          { createdBy: email },
          { hrRecruiters: { [Op.contains]: [email] } },
        ],
        isRequisitionDeleted: false,
      };
      return this.repository.getNumberOfRequisitionsForHrRecruiter(where);
    }
  }

  public async cancelRequisition(
    requisitionID: string,
    reason: string,
    email: string,
    role: string,
    transaction: any,
  ) {
    try {
      const response = await this.repository.readById(requisitionID);
      // console.log(response)
      if (response) {
        if (
          role === roles?.HIRING_MANAGER &&
          response?.hiringManager !== email
        ) {
          throw { statusCode: 403, message: 'Unauthorized' };
        }
        if (
          role === roles?.HR_RECRUITER &&
          ![...(response?.hrRecruiters ?? [])].includes(email)
        ) {
          throw { statusCode: 403, message: 'Unauthorized' };
        }
        if (role === roles?.BU_OWNER) {
          const businessUnit = response?.businessUnit ?? '';
          const emailOfBuOwner = await this.repository.getBusinessUnitEmail(
            businessUnit as string,
          );
          if (emailOfBuOwner !== email) {
            throw { statusCode: 403, message: 'Unauthorized' };
          }
        }
        if (response.requisitionStatus === requisitionStatus.CANCELLED) {
          throw {
            statusCode: 409,
            message: 'Requisition has already been cancelled',
          };
        }
      } else {
        throw {
          statusCode: 500,
          message: 'Requisition with this id not found',
        };
      }

      const cancelledRequisition = await this.repository.cancelRequisition(
        requisitionID,
        reason,
        email,
        transaction,
      );

      const { updatedRows } =
        await this.applicationRepository.closeAllApplications(
          requisitionID,
          email,
          transaction,
        );
      // console.log({updatedRows})
      const candidateIds: Array<number> = updatedRows?.map(
        (row: any) => row?.dataValues?.candidateID,
      );
      // console.log({candidateIds})
      const res =
        await this.candidateRepository.updateCandidateStatusWithTransaction(
          candidateIds,
          email,
          transaction,
        );
      // console.log({res})
      const cancelInterviews = await this.interviewService.cancelInterview(
        requisitionID,
        transaction,
      );
      // console.log(cancelInterviews);
      return cancelledRequisition;
    } catch (error) {
      throw error;
    }
  }
}

export default RequisitionService;
