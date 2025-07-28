import { NextFunction, Request, Response, Router } from 'express';
import { Op, WhereOptions } from 'sequelize';
import ApplicationService from '../services/Application.service';
import InterviewService from '../services/Interview.service';
import RequisitionService from '../services/Requisition.service';
import UserService from '../services/User.service';
import {
  applicationStatus as APPLICATION_STATUS,
  roles,
} from '../utils/constants.utils';
const { sequelize } = require('../../models/index');

function applications() {
  const router = Router();
  const applicationService = new ApplicationService();
  const requisitionService = new RequisitionService();
  const interviewService = new InterviewService();
  const userService = new UserService();
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { role, email } = (req as any)?.user ?? {
        role: '',
        email: '',
      };
      if (!role || !email) {
        return res.error('Role and email is not valid', null, 'AP-ROS-1', 500);
      }
      // if (role === roles.PANELIST) {
      //   return res.error('Forbidden', null, 'AP-GA-1', 403);
      // }
      const {
        // status = [],
        requisitionID,
        page = 0,
        pageSize = 10,
        noticePeriod,
        owner,
        minExperience,
        maxExperience,
        tags,
      }: {
        // status?: string[];
        requisitionID?: string;
        page?: number;
        pageSize?: number;
        noticePeriod?: string | number;
        owner?: string;
        minExperience?: string | number;
        maxExperience?: string | number;
        tags?: string[];
      } = req?.query ?? {
        // status: [],
        requisitionID: '',
        page: 1,
        pageSize: 10,
        noticePeriod: null,
        owner: null,
        minExperience: null,
        maxExperience: null,
        tags: null,
      };
      let status = null;
      let statusFilter: string = (req?.query?.status ?? null) as string;
      if (statusFilter) {
        status = statusFilter.split(',');
      }
      const whereClause: WhereOptions = {}; // Use Sequelize's WhereOptions type
      if (noticePeriod) {
        whereClause.noticePeriod = { [Op.lte]: noticePeriod };
      }
      if (owner) {
        if (role !== roles.HR_RECRUITER) {
          whereClause.owner = { [Op.iLike]: `%${owner}%` };
        } else {
          const allReportees: string[] =
            await userService.getAllReportees(email);
          if (allReportees.includes(owner))
            whereClause.owner = { [Op.iLike]: `%${owner}%` };
          else whereClause.owner = email;
        }
      }
      if (status && status.length > 0) {
        if (status.includes(APPLICATION_STATUS.TECHNICAL_HOLD)) {
          status.splice(status.indexOf(APPLICATION_STATUS.TECHNICAL_HOLD), 1); //to delete the technical hold status from the array
          // Use Op.or to handle both technical hold and application status
          whereClause[Op.or as unknown as keyof typeof Op] = [
            { applicationStatus: { [Op.in]: status } },
            { isTechnicalHold: true },
          ];
        } else {
          whereClause[Op.and as unknown as keyof typeof Op] = [
            { applicationStatus: { [Op.in]: status } },
            { isTechnicalHold: false },
          ];
          // whereClause.applicationStatus = { [Op.in]: status };
        }
      }

      if (minExperience || maxExperience) {
        whereClause.experience = {};

        if (minExperience) {
          whereClause.experience[Op.gte] = Number(minExperience);
        }

        if (maxExperience) {
          whereClause.experience[Op.lte] = Number(maxExperience);
        }
      }
      if (tags) {
        const tagsArray = (tags as unknown as string)
          .replace(/\[|\]|'/g, '')
          .split(',')
          .map((tag) => tag.trim());

        whereClause.tags = { [Op.contains]: tagsArray };
      }
      let totalNumberOfApplications = 0;
      if (requisitionID) {
        totalNumberOfApplications =
          await applicationService.readNumberOfApplicationsByRequisitionIDandFilters(
            requisitionID,
            whereClause,
            role,
            email,
            // page,
            // pageSize,
          );
      }
      if (!requisitionID) {
        return res.error('Missing requisition id', null, 'Bad Request', 400);
      } else if (!status && requisitionID) {
        if (role === roles?.HR_RECRUITER) {
          const requisitionDetails =
            await requisitionService.getRequisitionById(requisitionID);
          if (!requisitionDetails) {
            return res.error(
              'Unable to fetch the requisition details',
              null,
              'AP-ROS-2',
              500,
            );
          }
          if (
            !requisitionDetails?.hrRecruiters ||
            (requisitionDetails?.hrRecruiters ?? []).length === 0
          ) {
            return res.success('Data fetched successfully', [], 200);
          }
          whereClause.requisitionID = requisitionID;

          const assignedHrRecruiters = requisitionDetails?.hrRecruiters ?? [];

          const allAllowedRecruiters: string[] = [...assignedHrRecruiters];
          for (const hrRecruiter of assignedHrRecruiters) {
            //get managers of the recruiter
            const manager = await userService.findManagerOfUser(hrRecruiter);
            if (manager) allAllowedRecruiters.push(manager);
          }

          if (
            [...(allAllowedRecruiters ?? [])].includes(email) ||
            [...(requisitionDetails?.screeners ?? [])].includes(email)
          ) {
            const applications: any[] | undefined =
              await applicationService.readApplicationByRequisitionIdAndFilter(
                page,
                pageSize,
                whereClause,
                role,
                email,
              );
            if (!applications) {
              return res.error(
                'Unable to find applications',
                null,
                'AP-ROS-4',
                500,
              );
            }
            let allApplications: any = [];
            for (let application of applications as any[]) {
              const applicationID = application.dataValues.applicationID;
              const feedbackDetails =
                await interviewService.getFeedbackForApplicationId(
                  applicationID as any,
                );
              if (!feedbackDetails) {
                res.error(
                  'Unable to fetch feedback details',
                  null,
                  'AP-ROS-5',
                  500,
                );
              }
              const screeningQuestionnaire =
                await applicationService.getScreeningQuestionnaireWithoutTransaction(
                  applicationID,
                );
              const applicationObject = {
                ...application.get({ plain: true }),
                feedbacks: feedbackDetails?.map(
                  (item: any) => item?.dataValues ?? {},
                ),
                screeningQuestionnaire,
              };
              allApplications.push(applicationObject);
            }
            return res.success(
              'Applications fetched successfully',
              { data: allApplications, totalNumberOfApplications },
              200,
            );
          }
        } else if (
          [
            roles?.HIRING_MANAGER,
            roles.PANELIST,
            roles.HEAD_HR,
            roles.FINANCE,
            roles.BU_OWNER,
            roles.ADMIN,
            roles.BU_TA_HEAD,
          ].includes(role)
        ) {
          const requisitionDetailsResponse =
            await requisitionService.getRequisitionById(requisitionID);
          if (!requisitionDetailsResponse) {
            return res.error(
              'Unable to fetch the requisition details',
              null,
              'AP-ROS-6',
              500,
            );
          }
          const getNameOfBUAsTaHead =
            await requisitionService.getOnlyBuNamesByEmailForTAHead(email);
          if (
            !getNameOfBUAsTaHead.includes(
              requisitionDetailsResponse.businessUnit,
            ) &&
            role === roles.BU_TA_HEAD
          ) {
            return res.success('Data fetched successfully', [], 200);
          }
          const requisitionDetails =
            requisitionDetailsResponse?.dataValues ?? {};

          whereClause.requisitionID = requisitionID;
          if (
            email === requisitionDetails?.createdBy ||
            [...(requisitionDetails?.screeners ?? [])].includes(email) ||
            [...(requisitionDetails?.panelists ?? [])].includes(email) ||
            [...Object.values(roles)].includes(role)
          ) {
            let applications: any[] | undefined = [];
            try {
              applications =
                await applicationService.readApplicationByRequisitionIdAndFilter(
                  page,
                  pageSize,
                  whereClause,
                  role,
                  email,
                );
            } catch (error) {
              throw Error('Unable to find application details');
            }
            if (!applications) {
              return res.error(
                'Unable to find applications',
                null,
                'AP-ROS-4',
                500,
              );
            }
            let allApplications: any = [];
            for (let application of applications as any[]) {
              try {
                const applicationID = application.dataValues.applicationID;
                const feedbackDetails =
                  await interviewService.getFeedbackForApplicationId(
                    applicationID as any,
                  );
                if (!feedbackDetails) {
                  continue;
                }
                const screeningQuestionnaire =
                  await applicationService.getScreeningQuestionnaireWithoutTransaction(
                    applicationID,
                  );

                const applicationObject = {
                  ...application.get({ plain: true }),
                  feedbacks: feedbackDetails?.map(
                    (item: any) => item?.dataValues ?? {},
                  ),
                  screeningQuestionnaire,
                };
                allApplications.push(applicationObject);
              } catch (err) {
                continue;
              }
            }
            return res.success(
              'Applications fetched successfully',
              { data: allApplications, totalNumberOfApplications },
              200,
            );
          }
        } else {
          return res.error(
            'Unauthorized to access this route',
            null,
            'AP-ROS-8',
            401,
          );
        }
      } else if (requisitionID && status) {
        const requisitionDetails =
          await requisitionService.getRequisitionById(requisitionID);
        if (!requisitionDetails) {
          return res.error(
            'Unable to fetch the requisition',
            null,
            'AP-ROS-9',
            500,
          );
        }
        whereClause.requisitionID = requisitionID;

        // applicationStatus?.[status ?? ''] ?? ('' as string);
        const applications: any[] | undefined =
          await applicationService.readApplicationByRequisitionIdAndFilter(
            page,
            pageSize,
            whereClause,
            role,
            email,
          );
        if (!applications) {
          return res.error(
            'Unable to find applications',
            null,
            'AP-ROS-4',
            500,
          );
        }
        let allApplications: any = [];
        for (let application of applications as any[]) {
          const applicationID = application.dataValues.applicationID;
          const feedbackDetails =
            await interviewService.getFeedbackForApplicationId(
              applicationID as any,
            );
          if (!feedbackDetails) {
            res.error(
              'Unable to fetch feedback details',
              null,
              'AP-ROS-5',
              500,
            );
          }
          const screeningQuestionnaire =
            await applicationService.getScreeningQuestionnaireWithoutTransaction(
              applicationID,
            );
          const applicationObject = {
            ...application.get({ plain: true }),
            feedbacks: feedbackDetails?.map(
              (item: any) => item?.dataValues ?? {},
            ),
            screeningQuestionnaire,
          };
          allApplications.push(applicationObject);
        }
        return res.success(
          'Applications fetched successfully',
          { data: allApplications, totalNumberOfApplications },
          200,
        );
      } else {
        return res.error(
          'Unauthorized to access this route',
          null,
          'AP-ROS-12',
          401,
        );
      }
      return res.success('successfully fetched data', [], 200);
    } catch (error) {
      next(error);
    }
  });

  router.get(
    '/offers',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };
        const {
          page = 0,
          pageSize = 10,
          f = null,
          applicationStatus,
          searchQuery = '',
          requisitionStatus = 'ACTIVE',
          vertical = '',
          offerStatus = '',
          businessUnit = '',
          order = 'DESC',
          orderKey = 'applicationID',
          joiningMonth = null,
        }: {
          page?: number;
          pageSize?: number;
          f?: string[] | null;
          applicationStatus?: string;
          searchQuery?: string;
          requisitionStatus?: string;
          businessUnit?: string;
          vertical?: string;
          offerStatus?: string;
          order?: string;
          orderKey?: string;
          joiningMonth?: string | null;
        } = req?.query ?? {};

        const filters: Record<string, any> = {};
        const requisitionFilters: Record<string, any> = {};
        const applicationFilters: Record<string, any> = {};
        if (joiningMonth) {
          const selectedYear = Number(joiningMonth.split('-')[0]);
          const selectedMonth = Number(joiningMonth.split('-')[1]);
          const startOfMonth = new Date(
            Date.UTC(selectedYear, selectedMonth, 1),
          );
          const endOfMonth = new Date(
            Date.UTC(selectedYear, selectedMonth + 1, 0),
          );
          const formatDate = (date: string | Date) =>
            new Date(date).toISOString().slice(0, 10);
          applicationFilters.dateOfJoining = {
            [Op.between]: [formatDate(startOfMonth), formatDate(endOfMonth)],
          };
        }
        if (requisitionStatus) {
          requisitionFilters.requisitionStatus = requisitionStatus;
        }
        if (vertical) {
          applicationFilters.vertical = vertical;
        }
        if (offerStatus) {
          applicationFilters.offerStatus = offerStatus;
          applicationFilters.applicationStatus = APPLICATION_STATUS.OFFERED;
        }
        if (
          applicationStatus &&
          [
            APPLICATION_STATUS.OFFER_DISCUSSION,
            APPLICATION_STATUS.OFFERED,
            APPLICATION_STATUS.BU_REJECT,
            APPLICATION_STATUS.TA_OFFER_APPROVED,
            APPLICATION_STATUS.TA_OFFER_REJECTED,
          ].includes(applicationStatus)
        ) {
          filters.applicationStatus = applicationStatus;
        }

        const offers = await applicationService.getAllOffersForBU_Owner(
          role,
          email,
          page,
          pageSize,
          f,
          filters,
          requisitionFilters,
          applicationFilters,
          searchQuery!,
          businessUnit,
          order,
          orderKey,
        );
        return res.success('Offers fetched successfully', offers, 200);
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/offers/:applicationID', //to get all the requisition candidate and feedback details of an applicant
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { role, email } = (req as any)?.user ?? {
          role: '',
          email: '',
        };
        const applicationID = Number(req?.params?.applicationID) ?? null;
        if (!applicationID) {
          return res.error('Please enter the applicationID', null, 'AP-OF-01');
        }

        const offers =
          await applicationService.getAllDetailsOfCandidateForOffers(
            applicationID,
            email,
            role,
          );
        return res.success('Offers fetched successfully', offers, 200);
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default applications;
