import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { IRequisition } from '../database/models/Requisition.models';
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();

 
  public getRequisitionById(requisitionID:string):Promise<IRequisition | undefined>{
    return this.repository.readById(requisitionID);
  }
  public async updateStatus(requisitionID:string,status:"APPROVED" | "REJECTED",role:string):Promise<string | IRequisition | undefined>{
    return this.repository.updateStatus(requisitionID,status,role);
  }


  public async getRequisitionsByRole(role:string,email:string,page:number,pageSize:number):Promise<IRequisition[] | undefined>{ //role is the role of user who is signing in such as HIRING_MANAGER and HR_RECRUITER only
console.log(page,pageSize)
    return this.repository.readByRole(role,email,page,pageSize);
  }

  public async create(requisitionObject:IRequisition):Promise<IRequisition | undefined>{
    return this.repository.create(requisitionObject);
  }
}

export default RequisitionService;
