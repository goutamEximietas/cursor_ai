import ApplicationRepository from '../database/repositories/Application.repository';
import { ApplicationAttributes } from '../database/models/Application.models';
class ApplicationService {
  private repository: ApplicationRepository = new ApplicationRepository();

 // methods
  public createApplication(entity: ApplicationAttributes): Promise<ApplicationAttributes|undefined> {
    return this.repository.create(entity);
  }
  public readApplication(id:string) {
    return this.repository.readById(id);
  }
  public readApplicationByStatus(status:string,id:string){
    return this.repository.readByStatus(status,id);
  }
  public updateApplication(id:string,status:string,prevStatus:string,email:string){
    return this.repository.updateStatus(id,status,prevStatus,email);
  }
  public readApplicationByRequisitionId(requisitionID:string){
    return this.repository.readByRequisitionId(requisitionID);
  }
  public readNumberOfApplicationsByRequisitionID(requisitionID:string){
    return this.repository.readNumberOfApplicationsByRequisitionID(requisitionID);
  }
}

export default ApplicationService;