import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { Requisition } from '../database/models/Requisition.models';
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();

 
  public getRequisitionById(requisitionID:string):Requisition | undefined{
    return this.repository.readById(requisitionID);
  }
}

export default RequisitionService;
