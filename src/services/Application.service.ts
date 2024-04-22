import ApplicationRepository from '../database/repositories/Application.repository';
import { ApplicationAttributes, FilterInterface } from '../database/models/Application.models';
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
    condition: FilterInterface
  ) {
    return this.repository.readByStatus(status, page, pageSize,condition);
  }
  public updateApplication(id: string, status: string, email: string) {
    return this.repository.updateStatus(id, status, email);
  }
  public readApplicationByRequisitionIdAndFilter(
    page: number,
    pageSize: number,
    condition: FilterInterface
  ) {
    return this.repository.readByRequisitionIdAndFilter(page, pageSize,condition);
  }
  public readNumberOfApplicationsByRequisitionID(requisitionID: string) {
    return this.repository.readNumberOfApplicationsByRequisitionID(
      requisitionID,
    );
  }
  public updateStatusToCloseForRemainingApplicant(requisitionID: string, applicationID: string) {
    return this.repository.closeApplications(
      requisitionID,
      applicationID,
    );
  }

  public readApplicationsByRequisitionIDAndCandidateID(requisitionID:string,candidateID:string){
    return this.repository.readApplicationsByRequisitionIDAndCandidateID(requisitionID,candidateID)
  }
}

export default ApplicationService;