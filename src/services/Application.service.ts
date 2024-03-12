import ApplicationRepository from '../database/repositories/Application.repository';
import { ApplicationAttributes, filterInterface } from '../database/models/Application.models';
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
  public readApplicationByStatusAndFilter(
    status: string,
    page: number,
    pageSize: number,
    condition: filterInterface
  ) {
    return this.repository.readByStatus(status, page, pageSize,condition);
  }
  public updateApplication(id: string, status: string, email: string) {
    return this.repository.updateStatus(id, status, email);
  }
  public readApplicationByRequisitionIdAndFilter(
    page: number,
    pageSize: number,
    condition: filterInterface
  ) {
    return this.repository.readByRequisitionIdAndFilter(page, pageSize,condition);
  }
  public readNumberOfApplicationsByRequisitionID(requisitionID: string) {
    return this.repository.readNumberOfApplicationsByRequisitionID(
      requisitionID,
    );
  }
}

export default ApplicationService;