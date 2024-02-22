import { Requisition } from '../models/Requisition.models';
import Repository from '../repository';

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
  hrRecruiter: "hr@example.com",
  requisitionStatus: "PENDING",
  hrApprovalStatus: "APPROVED",
  buApprovalStatus: "APPROVED",
  financeApprovalStatus: "PENDING",
  createdAt: "2024-01-01T00:00:00Z"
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
}

export default RequisitionRepository;
