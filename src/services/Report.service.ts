import { createExcelSheet, createRequisitionExcelSheet } from '../utils/functions.utils';
import ApplicationRepository from '../database/repositories/Application.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { IRequisition } from '../database/models/Requisition.models';
import { ApplicationAttributes } from '../database/models/Application.models';
import { applicationStatus } from '../utils/constants.utils';
class ReportService {
  private applicationRepository: ApplicationRepository =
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



  public async getReportsAllRequisition(businessUnit: string,email:string) {
    let requisitions: IRequisition[];
    if (!businessUnit || businessUnit === "") {
      if(!email||email==="")
      {
        requisitions = await this.requisitionRepository.readAllRequisition();
      }
      else{
        requisitions = await this.requisitionRepository.readRequisitionsByEmails(email);
      }
    }
    else {
      requisitions = await this.requisitionRepository.getRequisitionByBusinessUnits(
        businessUnit,
      );

      if (requisitions.length === 0 || !requisitions) {
        return {
          message: 'Invalid business unit or no applications found',
          data: []
        };
      }
    }
    const requisitionIds = requisitions.map((requisition) => requisition.requisitionID);

    await Promise.all(
      requisitionIds.map(async (requisitionId: any, index) => {
        const noOfApplications = await this.applicationRepository.readNumberOfApplicationsByRequisitionID(requisitionId as any);
        requisitions[index].dataValues.numberOfApplications = noOfApplications;

        const applicationData = await this.applicationRepository.readApplicationByRequisitionId(requisitionId as any);
        requisitions[index].dataValues.applicationData = applicationData;
        //reading other features
        let noOfSelected = 0;
        let offered = 0;
        const applicationDatas: ApplicationAttributes[] = await this.applicationRepository.readApplicationByRequisitionId(requisitionId);
        applicationDatas.map((application) => {
          if (application.applicationStatus === applicationStatus.SCREEN_SELECT) {
            noOfSelected++;
          }
          if (application.applicationStatus === applicationStatus.OFFERED) {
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
