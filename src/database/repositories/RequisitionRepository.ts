import { Requisition } from '../models/Requisition.models';
import Repository from '../repository';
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
class RequisitionRepository implements Repository<Requisition, string> {
  
  read(): Requisition[] {
    throw new Error('Method not implemented.');
  }
  readById(requisitionID: string): Requisition | undefined  {
    // throw new Error('Method not implemented.');
    return data.find((req) => req.requisitionID === requisitionID);

    // return data[0]; //change it to get responses from database
  }
  create(entity: Requisition): Requisition {
    // database entry
    data.push(entity);
    return entity;
  }
  update(entity: Requisition): Requisition {
    throw new Error('Method not implemented.');
  }
  delete(entity: Requisition): Requisition {
    throw new Error('Method not implemented.');
  }
  updateStatus(requisitionID:string,status:"APPROVED" | "REJECTED",role:string): Requisition | undefined | string{
    const requisitionToUpdate:Requisition | undefined = data.find((req) => req.requisitionID === requisitionID);

    if (requisitionToUpdate===undefined){
      return undefined
    }
    if (role===roles.HR)
      if (requisitionToUpdate.hrApprovalStatus===approvalStatus.PENDING)
        requisitionToUpdate.hrApprovalStatus=status;
      else
        return "HR has already updated the status"
    else if (role === roles.BU)
      if (requisitionToUpdate.buApprovalStatus===approvalStatus.PENDING)
        requisitionToUpdate.buApprovalStatus=status;
      else
        return "BU has already updated the status"
    else if (role === roles.FINANCE)
      if (requisitionToUpdate.financeApprovalStatus===approvalStatus.PENDING)
        requisitionToUpdate.financeApprovalStatus=status;
      else
        return "FINANCE has already updated the status"
    else
      return undefined

    if(requisitionToUpdate.hrApprovalStatus===approvalStatus.APPROVED &&  requisitionToUpdate.buApprovalStatus===approvalStatus.APPROVED && requisitionToUpdate.financeApprovalStatus===approvalStatus.APPROVED){
      requisitionToUpdate.requisitionStatus=approvalStatus.APPROVED;
    }
    if(requisitionToUpdate.hrApprovalStatus===approvalStatus.REJECTED ||  requisitionToUpdate.buApprovalStatus===approvalStatus.REJECTED || requisitionToUpdate.financeApprovalStatus===approvalStatus.REJECTED){
      requisitionToUpdate.requisitionStatus=approvalStatus.REJECTED;
    }

    return requisitionToUpdate;
  }
  readByRole(role:string,email:string,page: number, pageSize: number):Requisition[] | undefined {
    
    let filteredData: Requisition[];
    if (role===roles.HR_RECRUITER)
      filteredData = data.filter((req) => req.hrRecruiter === email); //filtering data for hr-recruiter
    else if (role===roles.HIRING_MANAGER)
      filteredData = data.filter((req) => req.createdBy === email); //filtering data for hiring manager
    else 
      return undefined;

    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedData = filteredData.slice(startIndex, endIndex); //creating data with paginations

  return paginatedData;
  }
}

export default RequisitionRepository;
