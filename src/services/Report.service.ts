import { createExcelSheet } from '../utils/functions.utils';
import ApplicationRepository from '../database/repositories/Application.repository';
class ReportService {
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();

  public async getReportsByRequisitionID(requisitionID: string) {
      const applications =
        await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionID(
          requisitionID,
        );
      if (!applications || applications.length === 0) {
        throw {
          message: 'Applications for requisitionID not found',
        };
      }
      // console.log(applications)

      // Applications is an array of objects representing application data
    return createExcelSheet(applications);
  }
}

export default ReportService;
