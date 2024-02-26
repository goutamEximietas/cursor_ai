import { Requisition } from '../models/Requisition.models';
// import Repository from '../repository';
import {approvalStatus, roles} from "../../utils/constants.utils"
let data: Requisition[] = [{
  requisitionID: "1234567890",
  jobDescription: "Develop and maintain web applications",
  band: "B1",
  grade: "G4",
  title: "Software Engineer",
  skills: ["TypeScript", "React", "Node.js"],
  businessUnit: "Software Development",
  panelists: ["John Doe", "Jane Smith"],
  interviewRounds: [
    {
      name: "Technical Interview",
      interviewers: ["John Doe"]
    },
    {
      name: "HR Interview",
      interviewers: ["Jane Smith"]
    }
  ],
  location: "Remote",
  hrRecruiter: "john@example.com",
  requisitionStatus: "PENDING",
  hrApprovalStatus: "APPROVED",
  buApprovalStatus: "APPROVED",
  financeApprovalStatus: "PENDING",
  createdAt: "2024-01-01T00:00:00Z",
  createdBy: "abc@example.com"
},{
  requisitionID: "12345",
  jobDescription: "Senior Software Engineer",
  band: "Band A",
  grade: "Grade 5",
  title: "Software Engineer",
  skills: ["Java", "Spring Boot"],
  businessUnit: "IT",
  panelists: ["John Doe", "Jane Smith", "Alex Johnson", "Emily Brown"],
  interviewRounds: [
      { name: "Round 1", interviewers: ["John Doe", "Jane Smith"] },
      { name: "Round 2", interviewers: ["Alex Johnson", "Emily Brown"] }
  ],
  location: "Bhubaneswar",
  hrRecruiter: "john@example.com",
  requisitionStatus: "PENDING",
  hrApprovalStatus: "PENDING",
  buApprovalStatus: "PENDING",
  financeApprovalStatus: "PENDING",
  createdAt: "2024-01-30T10:00:00Z",
  createdBy: "abcd@example.com"
},{
  requisitionID: "67890",
  jobDescription: "Senior Software Engineer2",
  band: "Band A",
  grade: "Grade 5",
  title: "Software Engineer",
  skills: ["Java", "Spring Boot"],
  businessUnit: "IT",
  panelists: ["John Doe", "Jane Smith", "Alex Johnson", "Emily Brown"],
  interviewRounds: [
      { name: "Round 1", interviewers: ["John Doe", "Jane Smith"] },
      { name: "Round 2", interviewers: ["Alex Johnson", "Emily Brown"] }
  ],
  location: "Bhubaneswar",
  hrRecruiter: "john@example.com",
  requisitionStatus: "PENDING",
  hrApprovalStatus: "PENDING",
  buApprovalStatus: "PENDING",
  financeApprovalStatus: "PENDING",
  createdAt: "2023-01-31T10:00:00Z",
  createdBy:"abc@example.com"
}];
// class RequisitionRepository implements Repository<Requisition, string> {
class RequisitionRepository{
  
  read(): Requisition[] {
    throw new Error('Method not implemented.');
  }
  async readById(requisitionID: string): Promise<IRequisition | undefined> {
    // throw new Error('Method not implemented.');
    const responseData = await Requisition.findByPk(requisitionID);
    return responseData as IRequisition;

    // return data[0]; //change it to get responses from database
  }
  async create(entity: IRequisition): Promise<IRequisition> {
    const responseData = await Requisition.create(entity as Omit<any, string>);
    return responseData as IRequisition;
  }
  update(entity: IRequisition): IRequisition {
    throw new Error('Method not implemented.');
  }
  delete(entity: IRequisition): IRequisition {
    throw new Error('Method not implemented.');
  }
  async updateStatus(requisitionID: string,status: 'APPROVED' | 'REJECTED',role: string,):    Promise<IRequisition | undefined | string> {
    const requisitionToUpdate = (await Requisition.findByPk(
      requisitionID,
    )) as IRequisition | null;

    if (requisitionToUpdate === null) {
      return undefined;
    }

    if (role === roles.HEAD_HR) {
      if (requisitionToUpdate.hrApprovalStatus === approvalStatus.PENDING) {
        requisitionToUpdate.hrApprovalStatus = status;
      } else {
        return Promise.resolve('HR has already updated the status');
      }
    } else if (role === roles.BU) {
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

  async readByRole(
    role: string,
    email: string,
    page: number,
    pageSize: number,
  ): Promise<IRequisition[] | undefined> {
    let paginatedData = [];
    const offset = (page - 1) * pageSize;
    if (role === roles.HR_RECRUITER)
      // filteredData = data.filter((req) => req.hrRecruiter === email); //filtering data for hr-recruiter
      paginatedData = await Requisition.findAll({
        limit: pageSize,
        offset: offset,
        where: {
          hrRecruiter: email,
        },
      });
    else if (role === roles.HIRING_MANAGER)
      // filteredData = data.filter((req) => req.createdBy === email); //filtering data for hiring manager
      paginatedData = await Requisition.findAll({
        limit: pageSize,
        offset: offset,
        where: {
          createdBy: email,
        },
      });
    else return undefined;

    return paginatedData as IRequisition[];
  }
}

export default RequisitionRepository;
