import { IBusinessUnit } from 'database/models/BusinessUnit.models';
import { ApplicationAttributes } from '../database/models/Application.models';
import { IRequisition } from '../database/models/Requisition.models';
import ApplicationRepository from '../database/repositories/Application.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import {
  applicationStatus,
  roles,
  TypeReportQueryType,
} from '../utils/constants.utils';
import {
  createExcelFromFeedbacks,
  createExcelSheetForRequisitionIDs,
  createExcelSheetForRequisitionIDsV2,
  createExcelSheetForSummaryReport,
  getDaysDifference,
} from '../utils/functions.utils';
class ReportService {
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  private requisitionRepository: RequisitionRepository =
    new RequisitionRepository();

  public async getSummaryDataForRequisitionIDs(
    requisitionIDs: string[],
    filter: any,
  ) {
    let requisitions: IRequisition[];

    requisitions =
      await this.requisitionRepository.getRequisitionsByRequisitionIDsWithAttributes(
        requisitionIDs,
        filter,
      );
    if (requisitions.length === 0 || !requisitions) {
      return {
        requisitions: [],
        maxInterviewRounds: 0,
      };
    }
    const requisitionIds = requisitions.map(
      (requisition) => requisition.requisitionID,
    );
    let maxInterviewRounds = 0;
    await Promise.all(
      requisitionIds.map(async (requisitionId: any, index) => {
        const noOfApplications =
          await this.applicationRepository.readNumberOfApplicationsByRequisitionID(
            requisitionId as any,
          );
        requisitions[index].dataValues.totalNumberOfApplications =
          noOfApplications;

        const { interviewRounds } = JSON.parse(
          JSON.stringify(
            await this.requisitionRepository.getInterviewRoundsByRequisitionID(
              requisitionId,
            ),
          ),
        );
        if (interviewRounds.length >= maxInterviewRounds)
          maxInterviewRounds = interviewRounds.length;
        const applicationDatas: ApplicationAttributes[] =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId,
          );
        const holdApplicationCount =
          await this.applicationRepository.readNumberOfApplicationByRequisitionIdWhichAreTechnicalHold(
            requisitionId,
          );
        const statusCount: Record<string, number> = {};

        // Loop through the applications and count the statuses
        applicationDatas.forEach(async (application) => {
          const status = application.applicationStatus;
          if (statusCount[status]) {
            statusCount[status] += 1;
          } else {
            statusCount[status] = 1;
          }
        });
        if (holdApplicationCount > 0)
          statusCount[applicationStatus.TECHNICAL_HOLD] = holdApplicationCount;

        requisitions[index].dataValues.status = statusCount;
        // requisitions[index].dataValues.holdApplicationCount = holdApplicationCount;
        const createdAt =
          await this.requisitionRepository.getCreationDateByRequisitionID(
            requisitionId,
          );
        requisitions[index].dataValues.daysSinceActive = getDaysDifference(
          createdAt.createdAt,
        );

        requisitions[index].dataValues.numberOfInterviewRounds =
          interviewRounds.length;
      }),
    );

    return { requisitions, maxInterviewRounds };
  }
  public async getSummaryReportsForRequisitionIDs(requisitionIDs: string[]) {
    let requisitions: IRequisition[];

    requisitions =
      await this.requisitionRepository.getRequisitionsByRequisitionIDs(
        requisitionIDs,
      );
    if (requisitions.length === 0 || !requisitions) {
      return {
        message: 'No requisitions found',
        data: [],
      };
    }
    const requisitionIds = requisitions.map(
      (requisition) => requisition.requisitionID,
    );

    let maxInterviewRounds = 0;
    await Promise.all(
      requisitionIds.map(async (requisitionId: any, index) => {
        const noOfApplications =
          await this.applicationRepository.readNumberOfApplicationsByRequisitionID(
            requisitionId as any,
          );
        requisitions[index].dataValues.totalNumberOfApplications =
          noOfApplications;

        const {
          interviewRounds,
          client,
          project,
          totalToJoin,
          createdBy,
          businessUnit,
          hrRecruiters,
          title,
          vertical,
          location,
        } = JSON.parse(
          JSON.stringify(
            await this.requisitionRepository.getInterviewRoundsByRequisitionID(
              requisitionId,
            ),
          ),
        );
        requisitions[index].dataValues.client = client;
        requisitions[index].dataValues.project = project;
        requisitions[index].dataValues.totalToJoin = totalToJoin;
        requisitions[index].dataValues.createdBy = createdBy;
        requisitions[index].dataValues.businessUnit = businessUnit;
        requisitions[index].dataValues.hrRecruiters = hrRecruiters;
        requisitions[index].dataValues.location = location;
        requisitions[index].dataValues.title = title;
        requisitions[index].dataValues.vertical = vertical;

        if (interviewRounds.length >= maxInterviewRounds)
          maxInterviewRounds = interviewRounds.length;

        const applicationDatas: ApplicationAttributes[] =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId,
          );
        const statusCount: Record<string, number> = {};
        const holdApplicationCount =
          await this.applicationRepository.readNumberOfApplicationByRequisitionIdWhichAreTechnicalHold(
            requisitionId,
          );

        // Loop through the applications and count the statuses
        applicationDatas.forEach(async (application) => {
          const status = application.applicationStatus;
          if (statusCount[status]) {
            statusCount[status] += 1;
          } else {
            statusCount[status] = 1;
          }
        });
        if (holdApplicationCount > 0)
          statusCount[applicationStatus.TECHNICAL_HOLD] = holdApplicationCount;
        requisitions[index].dataValues.status = statusCount;
        const createdAt =
          await this.requisitionRepository.getCreationDateByRequisitionID(
            requisitionId,
          );
        requisitions[index].dataValues.daysSinceActive = getDaysDifference(
          createdAt.createdAt,
        );

        requisitions[index].dataValues.numberOfInterviewRounds =
          interviewRounds.length;
      }),
    );
    return createExcelSheetForSummaryReport(requisitions);
  }
  public async getInsightReportData(
    businessUnit: string,
    queryType: TypeReportQueryType,
    joiningLocation: string | null,
    minExperience: string | null,
    maxExperience: string | null,
    statuses: string[],
    vertical: string | null,
    isTechnicalHold: boolean,
  ) {
    try {
      const response =
        await this.requisitionRepository.insightReportDataFromRequisitionAndApplication(
          businessUnit,
          queryType,
          joiningLocation,
          minExperience,
          maxExperience,
          statuses,
          vertical,
          isTechnicalHold,
        );
      return response;
    } catch (err) {
      throw err;
    }
  }

  public async getOfferStatusReports(businessUnit: string) {
    try {
      const response =
        await this.requisitionRepository.offerStatusReportFromRequisitionAndApplication(
          businessUnit,
        );
      return response;
    } catch (err) {
      throw err;
    }
  }

  public async offerStatusReport(businessUnit: string) {
    try {
      const response =
        await this.requisitionRepository.offerStatusReport(businessUnit);
      return response;
    } catch (err) {
      throw err;
    }
  }
  public async getJoinersReportByMonthAndYear(
    businessUnit: string,
    month: string,
    year: string,
  ) {
    try {
      const response =
        await this.requisitionRepository.getJoinersReportByMonthAndYear(
          businessUnit,
          month,
          year,
        );
      return response;
    } catch (err) {
      throw err;
    }
  }
  public async getTaTeamDashboard(
    businessUnit: string | null,
    emailOfSeachedUser: string | null,
    startDate: string | null,
    endDate: string | null,
  ) {
    try {
      const response = await this.requisitionRepository.getTaTeamDashboard(
        businessUnit,
        emailOfSeachedUser,
        startDate,
        endDate,
      );
      return response;
    } catch (err) {
      throw err;
    }
  }
  public async getBulkReports(
    requisitionIDs: string[],
    role: string,
    email: string,
  ) {
    try {
      let applicationsOfRequisitions: any = [];
      const requisitionDetails =
        await this.requisitionRepository.getNameAndRequisitionID(
          requisitionIDs,
        );
      if (requisitionDetails.length === 0) {
        throw { statusCode: 500, message: 'Unable to generate report' };
      }

      switch (role) {
        case roles.ADMIN:
        case roles.HEAD_HR:
        case roles.FINANCE:
        case roles.REPORT_VIEWER:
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
          const businessUnits = businessUnitsByEmail.map(
            (item) => item.businessUnit,
          );
          let requisitionIDsOfBU_OWNER;
          if (businessUnits.length >= 1)
            requisitionIDsOfBU_OWNER =
              await this.requisitionRepository.getAllRequisitionsOfBU_OWNER(
                businessUnits as any,
              );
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
        case roles.BU_TA_HEAD:
          const businessUnitDataArray: IBusinessUnit[] =
            await this.requisitionRepository.getBusinessUnitsForTaHead(email);
          const businessUnitsOfTaHead = businessUnitDataArray.map(
            (item) => item.businessUnit,
          );
          let requisitionIDsOfTA_HEAD;
          if (businessUnitsOfTaHead.length >= 1)
            requisitionIDsOfTA_HEAD =
              await this.requisitionRepository.getAllRequisitionsOfBU_OWNER(
                (businessUnitsOfTaHead ?? []) as any,
              );
          for (const requisitionID of requisitionIDs) {
            if (requisitionIDsOfTA_HEAD.includes(Number(requisitionID))) {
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
                await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionIdForHiringManager(
                  requisitionID,
                  email,
                );
              if (application) applicationsOfRequisitions.push(application);
            }
          }

          break;

        // case roles.HR_RECRUITER:
        //   const requisitionsOfHrRecruiter =
        //     await this.requisitionRepository.getAllRequisitionsOfHrRecruiter(
        //       email,
        //     );
        //   for (const requisitionID of requisitionIDs) {
        //     if (requisitionsOfHrRecruiter.includes(Number(requisitionID))) {
        //       const application =
        //         await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionIDWithRole(
        //           requisitionID,
        //           role,
        //           email,
        //         );
        //       if (application) applicationsOfRequisitions.push(application);
        //     }
        //   }
        //   break;

        default:
          throw { statusCode: 401, message: 'Invalid role' };
      }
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
  public async getBulkReportsV2(
    requisitionIDs: string[],
    role: string,
    email: string,
  ) {
    try {
      const requisitionDetails =
        await this.requisitionRepository.getNameAndRequisitionID(
          requisitionIDs,
        );

      if (requisitionDetails.length === 0) {
        throw { statusCode: 500, message: 'Unable to generate report' };
      }

      let allowedRequisitionIDs: string[] = [];

      switch (role) {
        case roles.ADMIN:
        case roles.HEAD_HR:
        case roles.FINANCE:
        case roles.REPORT_VIEWER:
          allowedRequisitionIDs = requisitionIDs;
          break;

        case roles.BU_OWNER: {
          const businessUnitsByEmail =
            await this.requisitionRepository.getBusinessUnits(email);
          const businessUnits = businessUnitsByEmail.map(
            (item) => item.businessUnit,
          );
          if (businessUnits.length > 0) {
            const requisitionIDsOfBU_OWNER =
              await this.requisitionRepository.getAllRequisitionsOfBU_OWNER(
                businessUnits as string[],
              );
            allowedRequisitionIDs = requisitionIDs.filter((id) =>
              requisitionIDsOfBU_OWNER.includes(Number(id)),
            );
          }
          break;
        }

        case roles.BU_TA_HEAD: {
          const businessUnitDataArray =
            await this.requisitionRepository.getBusinessUnitsForTaHead(email);
          const businessUnitsOfTaHead = businessUnitDataArray.map(
            (item) => item.businessUnit,
          );
          if (businessUnitsOfTaHead.length > 0) {
            const requisitionIDsOfTA_HEAD =
              await this.requisitionRepository.getAllRequisitionsOfBU_OWNER(
                businessUnitsOfTaHead as string[],
              );
            allowedRequisitionIDs = requisitionIDs.filter((id) =>
              requisitionIDsOfTA_HEAD.includes(Number(id)),
            );
          }
          break;
        }

        case roles.HIRING_MANAGER: {
          const requisitionIDsOfHiringManager =
            await this.requisitionRepository.getAllRequisitionsOfHiringManager(
              email,
            );
          allowedRequisitionIDs = requisitionIDs.filter((id) =>
            requisitionIDsOfHiringManager.includes(Number(id)),
          );
          break;
        }

        default:
          throw { statusCode: 401, message: 'Invalid role' };
      }

      if (allowedRequisitionIDs.length === 0) {
        throw {
          statusCode: 500,
          message: 'No data available to generate report',
        };
      }

      // Optimized bulk fetch
      const applicationsOfRequisitions =
        role === roles.HIRING_MANAGER
          ? await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionIDsForHiringManager(
              allowedRequisitionIDs,
              email,
            )
          : await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionIDs(
              allowedRequisitionIDs,
            );
      if (applicationsOfRequisitions.length === 0) {
        throw { statusCode: 500, message: 'Unable to generate report' };
      }

      return createExcelSheetForRequisitionIDsV2(applicationsOfRequisitions);
    } catch (error: any) {
      throw error;
    }
  }
  async getFeedbackReport(
    businessUnit: string,
    startDate: string,
    endDate: string,
  ) {
    try {
      const response = await this.applicationRepository.getFeedbackReport(
        businessUnit,
        startDate,
        endDate,
      );
      if (response.length === 0) {
        throw {
          statusCode: 500,
          message: 'No data available to generate report',
        };
      }

      return createExcelFromFeedbacks(response, businessUnit);
    } catch (err) {
      throw err;
    }
  }
}

export default ReportService;
