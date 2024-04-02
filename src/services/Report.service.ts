import { createExcelSheet } from '../utils/functions.utils';
import ApplicationRepository from '../database/repositories/Application.repository';
class ReportService {
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();

  public async getReportsByRequisitionID(requisitionID: string) {
    try {
      const applications =
        await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionID(
          requisitionID,
        );
      console.log({ applications });
      if (!applications || applications.length === 0) {
        throw {
          message: 'Applications for requisitionID not found',
        };
      }

      // Applications is an array of objects representing application data
      return createExcelSheet(applications);
    } catch (error) {
      throw { message: 'Error' };
    }
  }
}

export default ReportService;
