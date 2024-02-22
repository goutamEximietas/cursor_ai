import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { Requisition } from '../database/models/Requisition.models';
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();

 
  public getRequisitionById(requisitionID:string):Requisition | undefined{
    return this.repository.readById(requisitionID);
  }
  public updateStatus(requisitionID:string,status:"APPROVED" | "REJECTED",role:string):Requisition| undefined | string{
    return this.repository.updateStatus(requisitionID,status,role);
  }


  public getRequisitionsByRole(role:string,email:string,page:number,pageSize:number):Requisition[] | undefined{ //role is the role of user who is signing in such as HIRING_MANAGER and HR_RECRUITER only
    return this.repository.readByRole(role,email,page,pageSize);
  }

  public create(requisitionObject:Requisition):Requisition | undefined{
    return this.repository.create(requisitionObject);
  }
}

export default RequisitionService;
