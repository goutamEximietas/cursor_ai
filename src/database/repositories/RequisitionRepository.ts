import { Requisition } from '../models/Requisition.models';
import Repository from '../repository';

class RequisitionRepository implements Repository<Requisition, string> {
  read(): Requisition[] {
    throw new Error('Method not implemented.');
  }
  readById(id: string): Requisition | undefined {
    throw new Error('Method not implemented.');
  }
  create(entity: Requisition): Requisition {
    // database entry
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
