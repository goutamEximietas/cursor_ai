import { IRequisition, Requisition } from '../models/Requisition.models';
import Repository from '../repository';
import {
  applicationStatus,
  approvalStatus,
  requisitionStatus,
  roles,
} from '../../utils/constants.utils';
import { User, UserAttributes } from '../../database/models/User.models';
import { BusinessUnit, IBusinessUnit } from '../models/BusinessUnit.models';
import { Op } from 'sequelize';
import { ApplicationModel } from '../../database/models/Application.models';
// import { string } from 'joi';

class RequisitionRepository implements Repository<IRequisition, string> {
  read(): Promise<IRequisition[] | undefined> {
    throw new Error('Method not implemented.');
  }
  async readById(requisitionID: string): Promise<IRequisition | undefined> {
    // const responseData = await Requisition.findByPk(requisitionID);
    const responseData = await Requisition.findOne({
      where: {
        requisitionID: requisitionID,
        isRequisitionDeleted: false,
      },
    });
    return responseData as IRequisition;

    // return data[0]; //change it to get responses from database
  }
  async create(entity: IRequisition): Promise<IRequisition> {
    const responseData = await Requisition.create(entity as Omit<any, string>);
    console.log(responseData);
    return responseData as IRequisition;
  }
  update(entity: IRequisition): Promise<IRequisition> {
    throw new Error('Method not implemented.');
  }
  delete(entity: IRequisition): IRequisition {
    throw new Error('Method not implemented.');
  }
  async deleteByID(
    requisitionID: string,
    email: string,
  ): Promise<IRequisition | string> {
    const [affectedRowCount, affectedRows] = await Requisition.update(
      { isRequisitionDeleted: true },
      {
        where: {
          requisitionID: requisitionID,
          isRequisitionDeleted: false,
          createdBy: email,
        },
        returning: true, // include this option to return the updated rows
      },
    );
    await ApplicationModel.update(
      { applicationStatus: applicationStatus.CANCELLED },
      {
        where: {
          requisitionID: requisitionID,
        },
      },
    );
    if (affectedRowCount == 0) {
      return Promise.resolve('Requisition with this ID not found');
    }
    return affectedRows as IRequisition;
  }
  async updateStatus(
    requisitionID: string,
    status: 'APPROVED' | 'REJECTED',
    role: string,
    email: string,
    message: string,
  ): Promise<IRequisition | undefined | string> {
    // const requisitionToUpdate = (await Requisition.findByPk(
    //   requisitionID,
    // )) as IRequisition | null;
    // console.log(message);
    const requisitionToUpdate = (await Requisition.findOne({
      where: {
        requisitionID: requisitionID,
        isRequisitionDeleted: false,
      },
    })) as IRequisition | null; //updated this to check if it is deleted or not

    if (requisitionToUpdate === null) {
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
        const data = (await BusinessUnit.findAll({
          //getting the business units of BU_OWNER
          where: { email: email },
        })) as IBusinessUnit[];
        // console.log(data);  //[{businessUnits: 'BU1',email: 'bu1@example.com'},{businessUnit: 'BU2',email: 'bu1@example.com'}]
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
      const data = (await BusinessUnit.findAll({
        where: { email: email },
      })) as IBusinessUnit[];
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

    if (
      requisitionToUpdate.hrApprovalStatus === approvalStatus.APPROVED &&
      requisitionToUpdate.buApprovalStatus === approvalStatus.APPROVED &&
      requisitionToUpdate.financeApprovalStatus === approvalStatus.APPROVED
    ) {
      requisitionToUpdate.requisitionStatus = approvalStatus.APPROVED as any;
    }

    if (
      requisitionToUpdate.hrApprovalStatus === approvalStatus.REJECTED ||
      requisitionToUpdate.buApprovalStatus === approvalStatus.REJECTED ||
      requisitionToUpdate.financeApprovalStatus === approvalStatus.REJECTED
    ) {
      requisitionToUpdate.requisitionStatus = approvalStatus.REJECTED as any;
    }

    await (requisitionToUpdate as any).save();

    return requisitionToUpdate as IRequisition;
  }

  async closedStatus(requisitionID:string,status:string):Promise<IRequisition | undefined | string>{
    const updateRequisition = await Requisition.update({requisitionStatus:status},{where:{requisitionID}});
    if(updateRequisition){
      return updateRequisition as any;
    }else{
      return undefined;
    }
  }
  async readByRole(
    role: string,
    email: string,
    page: number,
    pageSize: number,
  ): Promise<IRequisition[] | undefined> {
    let paginatedData = [];
    const offset = (page - 1) * pageSize;
    if (role === roles.HR_RECRUITER)
      paginatedData = await Requisition.findAll({
        limit: pageSize,
        offset: offset,
        where: {
          hrRecruiter: email,
          isRequisitionDeleted: false,
        },
      });
    else if (role === roles.HIRING_MANAGER)
      paginatedData = await Requisition.findAll({
        limit: pageSize,
        offset: offset,
        where: {
          createdBy: email,
          isRequisitionDeleted: false,
        },
      });
    else if (role === roles.HEAD_HR || role === roles.FINANCE)
      paginatedData = await Requisition.findAll({
        limit: pageSize,
        offset: offset,
        where: {
          isRequisitionDeleted: false,
          requisitionStatus: requisitionStatus.PENDING,
        },
      });
    else if (role === roles.BU_OWNER) {
      const data = (await BusinessUnit.findAll({
        where: { email: email },
      })) as IBusinessUnit[];
      const businessUnits = data.map((item) => item.businessUnit);

      paginatedData = await Requisition.findAll({
        limit: pageSize,
        offset: offset,
        where: {
          isRequisitionDeleted: false,
          businessUnit: {
            [Op.in]: businessUnits,
          },
        },
      });
    } else {
      return undefined;
    }

    return paginatedData as IRequisition[];
  }

  async updateByID(
    requisitionID: string,
    requisitionObject: {
      skills?: string[];
      panelists?: string[];
      interviewRounds?: string[];
    },
    email: string,
  ): Promise<IRequisition | string> {
    try {
      const existingRequisition:IRequisition|null = await Requisition.findOne({
        where: {
          requisitionID: requisitionID,
          isRequisitionDeleted: false,
          createdBy: email,
        },
      });
  
      if (!existingRequisition) {
        return Promise.resolve('Requisition with this ID not found');
      }
  
      // Update the fields based on requisitionObject
      if (requisitionObject.skills) {
        existingRequisition.skills = requisitionObject.skills;
      }
  
      if (requisitionObject.panelists) {
        existingRequisition.panelists = requisitionObject.panelists;
      }
  
      if (requisitionObject.interviewRounds) {
        existingRequisition.interviewRounds = requisitionObject.interviewRounds;
      }
  
      // Save the changes
      await existingRequisition.save();
  
      return existingRequisition as IRequisition;
    } catch (error) {
      console.error('Error updating requisition:', error);
      return Promise.resolve('Error updating requisition');
    }
  }
  

  //to assign an HR recruiter to a requisition
  async assignHrRecruiter(
    requisitionID: string,
    hrRecruiter: string,
  ): Promise<IRequisition | string | undefined> {
    
    const requisitionToUpdate = (await Requisition.findOne({
      where: {
        requisitionID: requisitionID,
        isRequisitionDeleted: false,
      },
    })) as IRequisition | null;

    if (requisitionToUpdate === null) {
      return undefined;
    }

    if (requisitionToUpdate.requisitionStatus === requisitionStatus.APPROVED) {
      requisitionToUpdate.requisitionStatus =
        requisitionStatus.ACTIVE as any;
      requisitionToUpdate.hrRecruiter = hrRecruiter;
    } else if (
      requisitionToUpdate.requisitionStatus ===
      requisitionStatus.ACTIVE
    ) {
      return Promise.resolve('HR recruiter already assigned');
    } else {
      return Promise.resolve('Requisition is not yet approved');
    }
    await (requisitionToUpdate as any).save();

    return requisitionToUpdate as IRequisition;
  }

  async getEmailAndName(role: string): Promise<UserAttributes | string> {
    const user = (await User.findOne({
      where: {
        role: role,
      },
    })) as UserAttributes | null;

    if (user === null) {
      return Promise.resolve('User with this role not found');
    }
    const userDetails = { name: user.name, email: user.email };
    return userDetails as UserAttributes;
  }

  async getEmailAndNameOfBU(bu:string): Promise<UserAttributes | string>{
 
    const data = await BusinessUnit.findOne({
      where: { businessUnit: bu },
    }) as IBusinessUnit;

    const email = data.email;

    const user = await User.findOne({
      where: {
        email: email,
      },
    }) as UserAttributes | null;
  
    
    if (user === null) {
      return Promise.resolve('User with this role not found');
    }
    const userDetails = { name: user.name, email: user.email };
    return userDetails as UserAttributes;

  }
  async getBusinessUnitEmail(businessUnit:string):Promise<UserAttributes | string>{
    const businessUnitDetails = await BusinessUnit.findOne({where:{businessUnit:businessUnit}});
    if(businessUnitDetails){
      return (businessUnitDetails as any).email as string;
    }else{
      return "";
    }
  }
}
  
export default RequisitionRepository;
