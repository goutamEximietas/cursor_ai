import {
  createExcelSheet,
  createExcelSheetForRequisitionIDs,
  createRequisitionExcelSheet,
} from '../utils/functions.utils';
import ApplicationRepository from '../database/repositories/Application.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { IRequisition } from '../database/models/Requisition.models';
import { ApplicationAttributes } from '../database/models/Application.models';
import { applicationStatus, roles } from '../utils/constants.utils';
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

  public async getReportsAllRequisition(businessUnit: string, email: string) {
    let requisitions: IRequisition[];
    if (!businessUnit || businessUnit === '') {
      if (!email || email === '') {
        requisitions = await this.requisitionRepository.readAllRequisition();
      } else {
        requisitions =
          await this.requisitionRepository.readRequisitionsByEmails(email);
      }
    } else {
      requisitions =
        await this.requisitionRepository.getRequisitionByBusinessUnits(
          businessUnit,
        );

      if (requisitions.length === 0 || !requisitions) {
        return {
          message: 'Invalid business unit or no applications found',
          data: [],
        };
      }
    }
    const requisitionIds = requisitions.map(
      (requisition) => requisition.requisitionID,
    );

    await Promise.all(
      requisitionIds.map(async (requisitionId: any, index) => {
        const noOfApplications =
          await this.applicationRepository.readNumberOfApplicationsByRequisitionID(
            requisitionId as any,
          );
        requisitions[index].dataValues.numberOfApplications = noOfApplications;

        const applicationData =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId as any,
          );
        requisitions[index].dataValues.applicationData = applicationData;
        //reading other features
        let noOfSelected = 0;
        let offered = 0;
        const applicationDatas: ApplicationAttributes[] =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId,
          );
        applicationDatas.map((application) => {
          if (
            application.applicationStatus === applicationStatus.SCREEN_SELECT
          ) {
            noOfSelected++;
          }
          if (application.applicationStatus === applicationStatus.OFFERED) {
            offered++;
          }
        });
        requisitions[index].dataValues.noOfSelected = noOfSelected;
        requisitions[index].dataValues.offered = offered;
      }),
    );

    return createRequisitionExcelSheet(requisitions);
  }

  public async getSummaryReportsForRequisitionIDs(requisitionIDs: string[]) {
    let requisitions: IRequisition[];

    requisitions =
      await this.requisitionRepository.getRequisitionsByRequisitionIDs(
        requisitionIDs,
      );
    // console.log({requisitions})
    if (requisitions.length === 0 || !requisitions) {
      return {
        message: 'No requisitions found',
        data: [],
      };
    }
    const requisitionIds = requisitions.map(
      (requisition) => requisition.requisitionID,
    );

    await Promise.all(
      requisitionIds.map(async (requisitionId: any, index) => {
        const noOfApplications =
          await this.applicationRepository.readNumberOfApplicationsByRequisitionID(
            requisitionId as any,
          );
        requisitions[index].dataValues.numberOfApplications = noOfApplications;

        const applicationData =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId as any,
          );
        requisitions[index].dataValues.applicationData = applicationData;
        //reading other features
        let noOfSelected = 0;
        let offered = 0;
        const applicationDatas: ApplicationAttributes[] =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId,
          );
        applicationDatas.map((application) => {
          if (
            application.applicationStatus === applicationStatus.SCREEN_SELECT
          ) {
            noOfSelected++;
          }
          if (application.applicationStatus === applicationStatus.OFFERED) {
            offered++;
          }
        });
        requisitions[index].dataValues.noOfSelected = noOfSelected;
        requisitions[index].dataValues.offered = offered;
      }),
    );

    return createRequisitionExcelSheet(requisitions);
  }

  public async getBulkReports(
    requisitionIDs: string[],
    role: string,
    email: string,
  ) {
    try {
      let applicationsOfRequisitions: any = [];

      // console.log({requisitionIDs})
      const requisitionDetails =
        await this.requisitionRepository.getNameAndRequisitionID(
          requisitionIDs,
        );
      // console.log({requisitionDetails})
      if (requisitionDetails.length === 0) {
        throw { statusCode: 500, message: 'Unable to generate report' };
      }

      switch (role) {
        case roles.HEAD_HR:
        case roles.FINANCE:
          for (const requisitionID of requisitionIDs) {
            const application =
              await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionID(
                requisitionID,
              );
            if (application) applicationsOfRequisitions.push(application);
          }
          break;

        case roles.BU_OWNER:
          const businessUnitsByEmail =
            await this.requisitionRepository.getBusinessUnits(email);
          // console.log({businessUnitsByEmail})
          // console.log({requisitionIDs})
          const businessUnits = businessUnitsByEmail.map(
            (item) => item.businessUnit,
          );
          // console.log({businessUnits})
          let requisitionIDsOfBU_OWNER;
          if (businessUnits.length >= 1)
            requisitionIDsOfBU_OWNER =
              await this.requisitionRepository.getAllRequisitionsOfBU_OWNER(
                businessUnits as any,
              );
          // console.log({requisitionIDsOfBU_OWNER})
          for (const requisitionID of requisitionIDs) {
            if (requisitionIDsOfBU_OWNER.includes(Number(requisitionID))) {
              const application =
                await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionID(
                  requisitionID,
                );
              if (application) applicationsOfRequisitions.push(application);
            }
          }
          break;

        case roles.HIRING_MANAGER:
          const requisitionIDsOfHiringManager =
            await this.requisitionRepository.getAllRequisitionsOfHiringManager(
              email,
            );

          for (const requisitionID of requisitionIDs) {
            if (requisitionIDsOfHiringManager.includes(Number(requisitionID))) {
              const application =
                await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionID(
                  requisitionID,
                );
              if (application) applicationsOfRequisitions.push(application);
            }
          }

          break;

        case roles.HR_RECRUITER:
          const requisitionsOfHrRecruiter =
            await this.requisitionRepository.getAllRequisitionsOfHrRecruiter(
              email,
            );
          // console.log({requisitionsOfHrRecruiter})
          // console.log({requisitionIDs})
          for (const requisitionID of requisitionIDs) {
            if (requisitionsOfHrRecruiter.includes(Number(requisitionID))) {
              const application =
                await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionID(
                  requisitionID,
                );
              if (application) applicationsOfRequisitions.push(application);
            }
          }
          break;

        default:
          throw { statusCode: 401, message: 'Invalid role' };
      }
      // console.log({applicationsOfRequisitions});
      if (applicationsOfRequisitions.length == 0) {
        throw { statusCode: 500, message: 'Unable to generate report' };
      }
      return createExcelSheetForRequisitionIDs(
        applicationsOfRequisitions,
        requisitionDetails,
      );
    } catch (error: any) {
      throw error;
    }
  }
}

export default ReportService;
