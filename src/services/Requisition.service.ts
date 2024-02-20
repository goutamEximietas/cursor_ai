import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { Requisition } from '../database/models/Requisition.models';
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();

 // methods
  public createRequisition({ name, id }: Requisition): Requisition {
    const newRequisition: Requisition = {
      id,
      name,
    };
    return this.repository.create(newRequisition);
  }
}

export default RequisitionService;
