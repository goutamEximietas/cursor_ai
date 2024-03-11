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
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();
  private userRepository: UserRepository = new UserRepository();

  public getRequisitionById(
    requisitionID: string,
  ): Promise<IRequisition | undefined> {
    return this.repository.readById(requisitionID);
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
    } else {
      return Promise.resolve(
        'Your role doesnot have sufficient access to update this',
      );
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
      requisitionToUpdate.requisitionStatus = approvalStatus.APPROVED as any;
    }
    return this.repository.update(requisitionToUpdate);
  }
  
  public async closedStatus(
    requisitionID: string,
    status: string,
  ): Promise<string | IRequisition | undefined> {
    return this.repository.closedStatus(requisitionID, status);
  }

  public async getRequisitionsByRole(role: string, email: string, page: number, pageSize: number, filter: Record<string, any> = {}): Promise<IRequisition[]> { //role is the role of user who is signing in such as HIRING_MANAGER and HR_RECRUITER only
    // return this.repository.readByRole(role, email, page, pageSize);

    let paginatedData: IRequisition[] = [];
    const offset = (page - 1) * pageSize;
    if (role === roles.HR_RECRUITER) {
      const where = {
        hrRecruiter: email,
        isRequisitionDeleted: false,
      };
      paginatedData = await this.repository.findRequisitionWithWhereClause(
        pageSize,
        offset,
        where,
      );
      
    }
    else if (role === roles.HIRING_MANAGER) {
      const where={
        createdBy: email,
        isRequisitionDeleted: false,
      };
      paginatedData = await this.repository.findRequisitionWithWhereClause(
        pageSize,
        offset,
        where,
      );
    } else if (role===roles.HEAD_HR ) {
      const where = {
        isRequisitionDeleted: false,
        requisitionStatus: {
          [Op.in]: [requisitionStatus.PENDING, requisitionStatus.APPROVED],
        }
      };
      paginatedData = await this.repository.findRequisitionWithWhereClause(
        pageSize,
        offset,
        where,
      );
    } else if (roles.FINANCE === role) {
      const where = {
        isRequisitionDeleted: false,
        requisitionStatus: requisitionStatus.PENDING,
      };
      paginatedData = await this.repository.findRequisitionWithWhereClause(
        pageSize,
        offset,
        where,
      );
    } else if (role === roles.BU_OWNER) {
      const data: IBusinessUnit[] =
        await this.repository.getBusinessUnits(email);
      const businessUnits = data.map((item) => item.businessUnit);

      const where = {
        isRequisitionDeleted: false,
        businessUnit: {
          [Op.in]: businessUnits,
        },
        requisitionStatus: requisitionStatus.PENDING,
      };
      paginatedData = await this.repository.findRequisitionWithWhereClause(
        pageSize,
        offset,
        where,
      );
    }
    const filteredCandidates = filter
        ? paginatedData.filter(requisition =>
            Object.entries(filter).every(([key, value]) => requisition[key as keyof typeof requisition] === value)
          )
        : paginatedData;
    return filteredCandidates;
  }

  public async create(requisitionObject: IRequisition): Promise<IRequisition> {
    return this.repository.create(requisitionObject);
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
  ): Promise<IRequisition | string> {
    return this.repository.updateByID(requisitionID, requisitionObject, email);
  }

  public async assignHrRecruiter(
    requisitionID: string,
    hrRecruiter: string,
    email: string
  ): Promise<IRequisition | string | undefined> {
    const requisitionToUpdate: IRequisition | undefined =
      await this.repository.readById(requisitionID);

    if (!requisitionToUpdate) {
      return undefined;
    }
    return this.repository.assignHrRecruiter(requisitionToUpdate, hrRecruiter,email);
  }
  public getDetails(role: string) {
    return this.userRepository.getEmailAndName(role);
  }

  public getEmailAndNameOfBU(bu: string) {
    return this.repository.getEmailAndNameOfBU(bu);
  }

  public async getRequisitionDetails(requisitionID: string) {
    const requisitionDetails = await this.repository.readById(requisitionID);
    return requisitionDetails;
  }

  public async getBusinessUnitEmail(businessUnit: string) {
    return this.repository.getBusinessUnitEmail(businessUnit);
  }
}

export default RequisitionService;
