import {
  createExcelSheet,
  createExcelSheetForRequisitionIDs,
  createExcelSheetForSummaryReport,
  createRequisitionExcelSheet,
  getDaysDifference,
} from '../utils/functions.utils';
import ApplicationRepository from '../database/repositories/Application.repository';
import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { IRequisition } from '../database/models/Requisition.models';
import { ApplicationAttributes } from '../database/models/Application.models';
import {
  applicationStatus,
  feedbackStatus,
  roles,
  ROUND_REJECT_REGEX,
} from '../utils/constants.utils';
import { FeedbackRepository } from '../database/repositories/FeedbackRepository';
import { FeedbackAttributes } from '../database/models/Feedback.models';
class ReportService {
  private applicationRepository: ApplicationRepository =
    new ApplicationRepository();
  private requisitionRepository: RequisitionRepository =
    new RequisitionRepository();
  private feedbackRepository: FeedbackRepository = new FeedbackRepository();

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
    const requisitionDetails =
      await this.requisitionRepository.getInterviewRoundsByRequisitionID(
        requisitionID as unknown as number,
      );
    // console.log(applications)

    // Applications is an array of objects representing application data
    return createExcelSheet(applications, requisitionDetails);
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
    // console.log({requisitions})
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
        // console.log({ length: interviewRounds.length,interviewRounds});
        if (interviewRounds.length >= maxInterviewRounds)
          maxInterviewRounds = interviewRounds.length;

        // requisitions[index].dataValues.applicationData = applicationData;
        //reading other features
        // let noOfScreenSelected = 0;
        // let offered = 0;
        const applicationDatas: ApplicationAttributes[] =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId,
          );
        // applicationDatas.map((application) => {
        //   console.log({application:JSON.parse(JSON.stringify(application))})
        //   if (
        //     application.applicationStatus === applicationStatus.SCREEN_SELECT
        //   ) {
        //     noOfScreenSelected++;
        //   }
        //   if (application.applicationStatus === applicationStatus.OFFERED) {
        //     offered++;
        //   }
        // });
        const statusCount: Record<string, number> = {};

        // Loop through the applications and count the statuses
        applicationDatas.forEach(async (application) => {
          // if (ROUND_REJECT_REGEX.test(application.applicationStatus)) {
          //   const feedbacksOfApplication =
          //     await this.feedbackRepository.getFeedbacksByApplicationID(
          //       application.applicationID,
          //     );
          //   feedbacksOfApplication.forEach((feedback: FeedbackAttributes) => {
          //     if (feedback.feedbackStatus === feedbackStatus.REJECTED) {
          //       if (statusCount[`L${feedback.roundNumber}-REJECTED`]) {
          //         statusCount[`L${feedback.roundNumber}-REJECTED`] += 1;
          //       } else {
          //         statusCount[`L${feedback.roundNumber}-REJECTED`] = 1;
          //       }
          //     }
          //   });
          // }
          const status = application.applicationStatus;
          if (statusCount[status]) {
            statusCount[status] += 1;
          } else {
            statusCount[status] = 1;
          }
        });
        requisitions[index].dataValues.status = statusCount;
        const createdAt =
          await this.requisitionRepository.getCreationDateByRequisitionID(
            requisitionId,
          );
        requisitions[index].dataValues.daysSinceActive = getDaysDifference(
          createdAt.createdAt,
        );

        // requisitions[index].dataValues.noOfScreenSelected = noOfScreenSelected;
        // requisitions[index].dataValues.offered = offered;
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
        requisitions[index].dataValues.title = title;
        // requisitions[index].dataValues.joinedApplications =joinedApplications.length;

        // console.log({ length: interviewRounds.length,interviewRounds});
        if (interviewRounds.length >= maxInterviewRounds)
          maxInterviewRounds = interviewRounds.length;

        // requisitions[index].dataValues.applicationData = applicationData;
        //reading other features
        // let noOfScreenSelected = 0;
        // let offered = 0;
        const applicationDatas: ApplicationAttributes[] =
          await this.applicationRepository.readApplicationByRequisitionId(
            requisitionId,
          );
        const statusCount: Record<string, number> = {};

        // Loop through the applications and count the statuses
        applicationDatas.forEach(async (application) => {
          // if (ROUND_REJECT_REGEX.test(application.applicationStatus)) {
          //   const feedbacksOfApplication =
          //     await this.feedbackRepository.getFeedbacksByApplicationID(
          //       application.applicationID,
          //     );
          //   feedbacksOfApplication.forEach((feedback: FeedbackAttributes) => {
          //     if (feedback.feedbackStatus === feedbackStatus.REJECTED) {
          //       if (statusCount[`L${feedback.roundNumber}-REJECTED`]) {
          //         statusCount[`L${feedback.roundNumber}-REJECTED`] += 1;
          //       } else {
          //         statusCount[`L${feedback.roundNumber}-REJECTED`] = 1;
          //       }
          //     }
          //   });
          // }
          const status = application.applicationStatus;
          if (statusCount[status]) {
            statusCount[status] += 1;
          } else {
            statusCount[status] = 1;
          }
        });
        requisitions[index].dataValues.status = statusCount;
        const createdAt =
          await this.requisitionRepository.getCreationDateByRequisitionID(
            requisitionId,
          );
        requisitions[index].dataValues.daysSinceActive = getDaysDifference(
          createdAt.createdAt,
        );

        // requisitions[index].dataValues.noOfScreenSelected = noOfScreenSelected;
        // requisitions[index].dataValues.offered = offered;
        requisitions[index].dataValues.numberOfInterviewRounds =
          interviewRounds.length;
      }),
    );
    // console.log({requisitions})
    return createExcelSheetForSummaryReport(requisitions);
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
      // console.log({requisitionDetails})
      if (requisitionDetails.length === 0) {
        throw { statusCode: 500, message: 'Unable to generate report' };
      }

      switch (role) {
        case roles.ADMIN:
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
                await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionIdForHiringManager(
                  requisitionID,
                );
              // console.log({ application });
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
                await this.applicationRepository.readAllApplicationsAndFeedbacksByRequisitionIDWithRole(
                  requisitionID,
                  role,
                  email,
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
