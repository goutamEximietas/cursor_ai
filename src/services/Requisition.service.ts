import { UserAttributes } from 'database/models/User.models';
import { Op, Transaction } from 'sequelize';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import { IRequisition } from '../database/models/Requisition.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import UserRepository from '../database/repositories/UserRepository';
import {
  approvalStatus,
  requisitionStatus,
  roles,
} from '../utils/constants.utils';
import InterviewService from './Interview.service';
import ApplicationService from './Application.service';

import { ITitles } from 'database/models/title';
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();
  private userRepository: UserRepository = new UserRepository();
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  private candidateRepository: CandidateRepository = new CandidateRepository();
  private interviewService = new InterviewService();
  private applicationService: ApplicationService = new ApplicationService();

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
    const { email: buEmails } = buDetails as UserAttributes;

    if (requisitionToUpdate.requisitionStatus === requisitionStatus.CANCELLED) {
      return Promise.resolve('Requisition is already cancelled');
    }
    if (status === requisitionStatus.REJECTED) {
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
      } else if (role === roles.ADMIN) {
        requisitionToUpdate.rejectionMessage = {
          ...requisitionToUpdate.rejectionMessage,
          admin: message,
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
        } else {
          return Promise.resolve('Invalid BU_OWNER');
        }
      }
    }
    if (role === roles.HEAD_HR) {
      if (requisitionToUpdate.requisitionStatus === approvalStatus.PENDING) {
        // requisitionToUpdate.hrApprovalStatus = status;
        if (buEmails.includes(email)) {
          requisitionToUpdate.buApprovalStatus = status;
        }
      } else {
        return Promise.resolve('HR has already updated the status');
      }
    } else if (role === roles.FINANCE) {
      if (requisitionToUpdate.requisitionStatus === approvalStatus.PENDING) {
        // requisitionToUpdate.financeApprovalStatus = status;
        if (buEmails.includes(email)) {
          requisitionToUpdate.buApprovalStatus = status;
        }
      } else {
        return Promise.resolve('FINANCE has already updated the status');
      }
    } else if ([roles.BU_OWNER, roles.ADMIN].includes(role)) {
      const data: IBusinessUnit[] =
        await this.repository.getBusinessUnits(email);
      const businessUnits = data.map((item) => item.businessUnit);
      if (
        businessUnits.includes(requisitionToUpdate.businessUnit) ||
        role === roles.ADMIN
      ) {
        if (requisitionToUpdate.buApprovalStatus === approvalStatus.PENDING) {
          requisitionToUpdate.buApprovalStatus = status;
        } else {
          return Promise.resolve('BU has already updated the status');
        }
      } else {
        return Promise.resolve('Invalid BU_OWNER');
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
    email: string,
    terminationReason?: string,
  ): Promise<string | IRequisition | undefined> {
    return this.repository.closedStatus(
      requisitionID,
      status,
      email,
      terminationReason,
    );
  }

  public async getRequisitionsByRole(
    role: string,
    email: string,
    page: number,
    pageSize: number,
    filter: Record<string, any> = {},
    searchQuery: string,
    attributes: string[],
    order: string,
    orderKey: string,
  ): Promise<{ data: IRequisition[]; totalNumberOfRequisitions: number }> {
    try {
      let paginatedData: IRequisition[] = [];
      let totalCount: number = 0;

      const buildSearchQueryWhereClause = () => {
        return {
          [Op.or]: [
            { businessUnit: { [Op.iLike]: `%${searchQuery}%` } },
            { requisitionID: parseInt(searchQuery, 10) || null },
            { hiringManager: { [Op.iLike]: `%${searchQuery}%` } },
            { title: { [Op.iLike]: `%${searchQuery}%` } },
            { designation: { [Op.iLike]: `%${searchQuery}%` } },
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
          case roles.ADMIN:
          case roles.HEAD_HR:
          case roles.FINANCE:
          case roles.REPORT_VIEWER:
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
                    { '$Requisition.hiringManager$': email },
                    {
                      '$Requisition.businessUnit$': { [Op.in]: businessUnits },
                    },
                    { screeners: { [Op.contains]: [email] } },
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
          case roles.BU_TA_HEAD:
            const businessUnitDataArray: IBusinessUnit[] =
              await this.repository.getBusinessUnitsForTaHead(email);
            const assingedBusinessUnitsForTaHead = businessUnitDataArray.map(
              (item) => item.businessUnit,
            );
            where = {
              [Op.and]: [
                where,
                {
                  [Op.or]: [
                    { '$Requisition.hiringManager$': email },
                    { createdBy: email },
                    {
                      '$Requisition.businessUnit$': {
                        [Op.in]: assingedBusinessUnitsForTaHead,
                      },
                    },
                    { screeners: { [Op.contains]: [email] } },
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
              [Op.and]: [
                where,
                {
                  [Op.or]: [
                    { hiringManager: email },
                    { screeners: { [Op.contains]: [email] } },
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

          case roles.HR_RECRUITER:
            const reportees = await this.userRepository.getAllReportees(email);
            const userEmailsArray = [...reportees, email];
            where = {
              [Op.and]: [
                where,
                {
                  [Op.or]: [
                    { createdBy: { [Op.in]: userEmailsArray } },
                    { hrRecruiters: { [Op.overlap]: userEmailsArray } },
                    { screeners: { [Op.overlap]: userEmailsArray } },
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

          default: //for PANELIST
            where = {
              [Op.and]: [where, { screeners: { [Op.contains]: [email] } }],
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

      const where = await constructWhereClause();
      if (page !== undefined && pageSize !== undefined) {
        const offset = page * pageSize;
        totalCount =
          await this.repository.countRequisitionWithWhereClause(where);
        paginatedData = await this.repository.findRequisitionWithWhereClause(
          pageSize,
          offset,
          where,
          attributes,
          role,
          order,
          orderKey,
        );
      } else {
        totalCount =
          await this.repository.countRequisitionWithWhereClause(where);
        paginatedData = await this.repository.findAllWithoutPagination(
          where,
          attributes,
          role,
        );
      }

      return { data: paginatedData, totalNumberOfRequisitions: totalCount };
    } catch (err) {
      return { data: [], totalNumberOfRequisitions: 0 };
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
    role: string,
  ): Promise<IRequisition | boolean> {
    const requisitionDetails = await this.repository.readById(requisitionID);
    if (!requisitionDetails) {
      throw new Error('Unable to find this requisition');
    }
    if (requisitionDetails.createdBy === email || role === roles.ADMIN) {
      const deletedRequisition = await this.repository.deleteById(
        requisitionID,
        email,
      );
      if (!deletedRequisition) throw new Error('Unable to delete requisition');
      return deletedRequisition;
    } else {
      throw new Error('Unauthorized');
    }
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
    requisitionID: number,
    requisitionObject: IRequisition,
    role: string,
    email: string,
    transaction: any,
  ): Promise<IRequisition | string | boolean> {
    const response = await this.repository.readOneWithTransaction(
      requisitionID,
      transaction,
    );

    if (
      [
        requisitionStatus.CLOSED,
        requisitionStatus.CANCELLED,
        requisitionStatus.REJECTED,
      ].includes(response?.requisitionStatus ?? '')
    ) {
      throw {
        statusCode: 500,
        message: 'Unable to update requisition',
        code: 'RQ-UA-1',
      };
    }
    if (response) {
      const { joinedApplications } = response;
      if (
        (requisitionObject.totalToJoin as number) <
        (joinedApplications as number[]).length
      ) {
        throw {
          statusCode: 500,
          message:
            'Total candidates required cannot be less than candidates joined',
        };
      }
      if (role === roles?.BU_OWNER) {
        const businessUnit = response?.businessUnit ?? '';
        const emailOfBuOwner: string[] =
          await this.repository.getBusinessUnitEmail(businessUnit as string);
        if (!emailOfBuOwner.includes(email)) {
          throw { statusCode: 403, message: 'Unauthorized' };
        }
      }
    } else {
      throw {
        statusCode: 500,
        message: 'Requisition with this id not found',
      };
    }
    const updatedData = await this.repository.updateAllByID(
      requisitionID,
      requisitionObject,
      email,
      transaction,
    );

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
    // if (requisitionToUpdate?.hrRecruiters) {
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
  public getUserDetails(role: string) {
    return this.userRepository.getUserDetails(role);
  }

  public getEmailAndNameOfBU(bu: string) {
    return this.repository.getEmailAndNameOfBU(bu);
  }
  public getTaHeadEmailAndNameOfBU(bu: string) {
    return this.repository.getTaHeadEmailAndNameOfBU(bu);
  }
  public getNameAndEmailOfBuOwner(bu: string) {
    return this.repository.getNameAndEmailOfBuOwner(bu);
  }

  public getDetailsOfHiringManager(email: string) {
    return this.repository.getDetailsOfHiringManager(email);
  }

  public async getRequisitionDetails(requisitionID: string) {
    const requisitionDetails = await this.repository.readById(requisitionID);
    return requisitionDetails;
  }

  public async getBusinessUnitEmail(businessUnit: string): Promise<string[]> {
    return this.repository.getBusinessUnitEmail(businessUnit);
  }
  public async getBusinessUnitByTaHeads(
    businessUnit: string,
  ): Promise<string[]> {
    return this.repository.getBusinessUnitByTaHeads(businessUnit);
  }
  public async addNewOwnerToExistingBusinessUnit(
    businessUnit: string,
    additionalBUOwner: string,
    transaction: Transaction,
  ) {
    return this.repository.updateBUOwners(
      businessUnit,
      additionalBUOwner,
      transaction,
    );
  }
  public async addNewTaHeadToExistingBusinessUnit(
    businessUnit: string,
    additionalTaHead: string,
    transaction: Transaction,
  ) {
    return this.repository.updateTaHeads(
      businessUnit,
      additionalTaHead,
      transaction,
    );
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
      if (
        [
          requisitionStatus.CLOSED,
          requisitionStatus.CANCELLED,
          requisitionStatus.REJECTED,
        ].includes(response?.requisitionStatus ?? '')
      ) {
        throw {
          statusCode: 500,
          message: 'Unable to cancel requisition',
          code: 'RQ-CA-1',
        };
      }
      if (response) {
        const { joinedApplications } = response;
        if ((joinedApplications as number[]).length > 0) {
          throw {
            statusCode: 500,
            message:
              'Requisition cannot be cancelled as candidate has already joined',
          };
        }
        if (
          role === roles?.HIRING_MANAGER &&
          response?.hiringManager !== email
        ) {
          throw { statusCode: 403, message: 'Unauthorized' };
        }
        const allAllowedRecruiters: string[] = [
          ...(response?.hrRecruiters ?? []),
        ];
        for (const hrRecruiter of response?.hrRecruiters ?? []) {
          //get managers of the recruiter
          const manager =
            await this.userRepository.findManagerOfUser(hrRecruiter);
          if (manager) allAllowedRecruiters.push(manager);
        }

        if (
          role === roles?.HR_RECRUITER &&
          !allAllowedRecruiters.includes(email)
        ) {
          throw { statusCode: 403, message: 'Unauthorized' };
        }
        if (role === roles?.BU_OWNER) {
          const businessUnit = response?.businessUnit ?? '';
          const emailOfBuOwner: string[] =
            await this.repository.getBusinessUnitEmail(businessUnit as string);
          if (!emailOfBuOwner.includes(email)) {
            throw { statusCode: 403, message: 'Unauthorized' };
          }
        }
        if (role === roles?.BU_TA_HEAD) {
          const businessUnit = response?.businessUnit ?? '';
          const businessUnitsOfRequestedUser =
            await this.getBuNamesByEmailForTAHead(email);
          const businessUnitsOfUser = businessUnitsOfRequestedUser.map(
            (buObject) => {
              return buObject?.businessUnit ?? '';
            },
          );
          if (!businessUnitsOfUser.includes(businessUnit)) {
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

      const { candidateIDs, applicationIDs } =
        await this.applicationRepository.readApplicationByRequisitionIdWithTransaction(
          requisitionID,
          transaction,
        );

      const res =
        await this.candidateRepository.updateCandidateStatusWithTransaction(
          candidateIDs,
          email,
          transaction,
        );

      await this.applicationService.bulkUpdateDateOfJoiningInCandidateWithTransaction(
        candidateIDs,
        null,
        email,
        transaction,
      );
      await this.applicationService.bulkUpdateJoiningLocationInCandidateWithTransaction(
        candidateIDs,
        null,
        email,
        transaction,
      );
      const cancelInterviews = await this.interviewService.cancelInterview(
        requisitionID,
        email,
        transaction,
      );
      return cancelledRequisition;
    } catch (error) {
      throw error;
    }
  }
  public async getBuNamesByEmail(email: string): Promise<IBusinessUnit[]> {
    return this.repository.getBusinessUnits(email);
  }

  public async getBuNamesByEmailForTAHead(
    email: string,
  ): Promise<IBusinessUnit[]> {
    return this.repository.getBusinessUnitsForTaHead(email);
  }
  public async getOnlyBuNamesByEmailForTAHead(email: string): Promise<any[]> {
    return this.repository.getAssignedBusinessUnitsNameForTaHead(email);
  }
  public async getAllTitles(): Promise<string[]> {
    const allTitles = await this.repository.getAllTitles();
    return allTitles?.map((titleIndex: ITitles) => titleIndex?.title);
  }
  public async addTitleFromRequisition(title: string) {
    try {
      this.repository.addTitleFromRequisition(title);
    } catch (err) {}
  }
  public async addApplicantAsJoinedToRequisition(
    requisitionID: number,
    applicationID: number,
    email: string,
  ): Promise<IRequisition> {
    const requisitionDetails = await this.repository.readById(
      requisitionID as unknown as string,
    );
    if (!requisitionDetails) {
      throw { statusCode: 500, message: 'Unable to get requisition details' };
    }
    const totalJoinedApplications = [
      ...(requisitionDetails?.joinedApplications ?? ([] as number[])),
      applicationID,
    ];
    return this.repository.updateJoinedApplicationsInRequisition(
      requisitionID,
      totalJoinedApplications,
      email,
    );
  }
  public async getAllPendingRequisitions() {
    return JSON.parse(
      JSON.stringify(await this.repository.getAllPendingRequisitions()),
    );
  }
  public async getAllRequisitionWhereRecruiterIsNotAssigned() {
    return JSON.parse(
      JSON.stringify(
        await this.repository.getAllRequisitionWhereRecruiterIsNotAssigned(),
      ),
    );
  }
  public async getRequisitionDetailsOfRequisitions(requisitionIDs: number[]) {
    const requisitionDetails =
      await this.repository.getRequisitionDetailsOfRequisitions(requisitionIDs);
    return JSON.parse(JSON.stringify(requisitionDetails));
  }

  public async getEmailAndNameOfBUOwners(businessUnits: string[]) {
    return JSON.parse(
      JSON.stringify(
        await this.repository.getEmailAndNameOfBUOwners(businessUnits),
      ),
    );
  }

  public async globalSearch(searchQuery: string, email: string, role: string) {
    const buildSearchQueryWhereClause = () => {
      return {
        [Op.or]: [
          !isNaN(parseInt(searchQuery)) && {
            requisitionID: { [Op.eq]: parseInt(searchQuery) },
          },
          { band: { [Op.iLike]: `%${searchQuery}%` } },
          { grade: { [Op.iLike]: `%${searchQuery}%` } },
          { title: { [Op.iLike]: `%${searchQuery}%` } },
          { designation: { [Op.iLike]: `%${searchQuery}%` } },
          { businessUnit: { [Op.iLike]: `%${searchQuery}%` } },
        ].filter(Boolean),
      };
    };
    let where = {};

    switch (role) {
      case roles.ADMIN:
      case roles.HEAD_HR:
      case roles.FINANCE:
        if (searchQuery) {
          where = { ...buildSearchQueryWhereClause() };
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
                { '$Requisition.hiringManager$': email },
                {
                  '$Requisition.businessUnit$': { [Op.in]: businessUnits },
                },
                { screeners: { [Op.contains]: [email] } },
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
          [Op.and]: [
            where,
            {
              [Op.or]: [
                { hiringManager: email },
                { screeners: { [Op.contains]: [email] } },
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

      case roles.HR_RECRUITER:
        where = {
          [Op.and]: [
            where,
            {
              [Op.or]: [
                { createdBy: email },
                { hrRecruiters: { [Op.contains]: [email] } },
                { screeners: { [Op.contains]: [email] } },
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

      default: //for PANELIST
        where = {
          [Op.and]: [where, { screeners: { [Op.contains]: [email] } }],
        };
        if (searchQuery) {
          where = {
            [Op.and]: [where, buildSearchQueryWhereClause()],
          };
        }
        break;
    }

    return JSON.parse(
      JSON.stringify(await this.repository.getRequisitionGlobalSearch(where)),
    );
  }
  public async getAllActiveReqs() {
    return JSON.parse(
      JSON.stringify(await this.repository.getAllActiveRequisitions()),
    );
  }
  public async getBusinessUnits(email: string) {
    return this.repository.getBusinessUnits(email);
  }
  public async getBusinessUnitsForTaHead(email: string) {
    return this.repository.getBusinessUnitsForTaHead(email);
  }

  public async getAllRequisitionsByHiringManager(email: string) {
    return this.repository.getAllRequisitionsByHiringManager(email);
  }
  public async replaceHiringManagerInRequisitions({
    requisitions,
    email,
    replacementEmail,
    transaction,
  }: {
    requisitions: IRequisition[];
    email: string;
    replacementEmail: string;
    transaction: any;
  }) {
    return this.repository.replaceHiringManagerInRequisitions({
      requisitions,
      email,
      replacementEmail,
      transaction,
    });
  }
}

export default RequisitionService;
