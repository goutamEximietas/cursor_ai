import { createExcelSheet, createRequisitionExcelSheet } from '../utils/functions.utils';
import ApplicationRepository from '../database/repositories/Application.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { IRequisition } from '../database/models/Requisition.models';
import { ApplicationAttributes } from '../database/models/Application.models';
import { applicationStatus } from '../utils/constants.utils';
class ReportService {
  private applicationRepository: ApplicationRepository=
    new ApplicationRepository();
  private requisitionRepository: RequisitionRepository = new RequisitionRepository();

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
  public async getReportsAllRequisition() {
    const requisitions: IRequisition[] = await this.requisitionRepository.readAllRequisition();
    const requisitionIds = requisitions.map((requisition) => requisition.requisitionID);

    await Promise.all(
      requisitionIds.map(async (requisitionId: any, index) => {
        const noOfApplications = await this.applicationRepository.readNumberOfApplicationsByRequisitionID(requisitionId as any);
        requisitions[index].dataValues.numberOfApplications = noOfApplications;

        const applicationData=await this.applicationRepository.readApplicationByRequisitionId(requisitionId as any);
        requisitions[index].dataValues.applicationData = applicationData;
        //reading other features
        let noOfSelected=0;
        let offered=0;
        const applicationDatas: ApplicationAttributes[]=await this.applicationRepository.readApplicationByRequisitionId(requisitionId);
        applicationDatas.map((application)=>{          
          if(application.applicationStatus===applicationStatus.SCREEN_SELECT){
            noOfSelected++;
          }
          if(application.applicationStatus===applicationStatus.OFFERED){
            offered++;
          }
        })
        requisitions[index].dataValues.noOfSelected = noOfSelected;
        requisitions[index].dataValues.offered = offered;
      })
    );

    return createRequisitionExcelSheet(requisitions);
  }

}

export default ReportService;
