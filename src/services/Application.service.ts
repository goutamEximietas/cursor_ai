import ApplicationRepository from '../database/repositories/Application.repository';
import { ApplicationAttributes } from '../database/models/Application.models';
class ApplicationService {
  private repository: ApplicationRepository = new ApplicationRepository();

  // methods
  public createApplication(
    entity: ApplicationAttributes,
  ): Promise<ApplicationAttributes | undefined> {
    return this.repository.create(entity);
  }
  public readApplication(id: string) {
    return this.repository.readById(id);
  }
  public readApplicationByStatus(
    status: string,
    id: string,
    page: number,
    pageSize: number,
  ) {
    return this.repository.readByStatus(status, id, page, pageSize);
  }
  public updateApplication(id: string, status: string, email: string) {
    return this.repository.updateStatus(id, status, email);
  }
  public readApplicationByRequisitionId(
    requisitionID: string,
    page: number,
    pageSize: number,
  ) {
    return this.repository.readByRequisitionId(requisitionID, page, pageSize);
  }
  public readNumberOfApplicationsByRequisitionID(requisitionID: string) {
    return this.repository.readNumberOfApplicationsByRequisitionID(
      requisitionID,
    );
  }
}

export default ApplicationService;