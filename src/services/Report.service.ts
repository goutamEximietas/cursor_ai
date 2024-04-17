import { createExcelSheet } from '../utils/functions.utils';
import ApplicationRepository from '../database/repositories/Application.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';

class ReportService {
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  private requisitionRepository: RequisitionRepository =
    new RequisitionRepository();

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

  // public async getReportsbyBusinessUnit(businessUnit: string) {
  //   const requistionsOfBusinessUnit =
  //     await this.requisitionRepository.getRequisitionByBusinessUnits(
  //       businessUnit,
  //     );

  //   if (requistionsOfBusinessUnit.length === 0 || !requistionsOfBusinessUnit) {
  //     throw {
  //       message: 'Invalid business unit or no applications found',
  //     };
  //   }

  //   const currentDate: Date = new Date();

  //   for (const requisition of requistionsOfBusinessUnit as any) {
  //     const givenTimestamp: Date = new Date(requisition.dataValues.createdAt);

  //     const differenceInDays: number =
  //       (currentDate.getTime() - givenTimestamp.getTime()) /
  //       (1000 * 60 * 60 * 24);

  //     requisition.dataValues.numberOfDaysOpen = differenceInDays.toFixed(0); // format the difference in days to two decimal places
  //     const numberOfApplications= await this.applicationRepository.readNumberOfApplicationsByRequisitionID(requisition.requisitionID);
  //     // console.log(numberOfApplications)
  //     requisition.dataValues.numberOfApplications = numberOfApplications;
  //   }
  //   // console.log(requistionsOfBusinessUnit);
  //   return createExcelSheetForBU(requistionsOfBusinessUnit as any[]);
  // }
}

export default ReportService;
