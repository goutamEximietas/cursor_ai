import { NextFunction, Request, Response, Router } from 'express';
import { Op } from 'sequelize';
import { IRequisition } from '../database/models/Requisition.models';
import ReportService from '../services/Report.service';
import RequisitionService from '../services/Requisition.service';
import { safeFetchAllowedAttributesForRequisition } from '../utils/allowedAttributes.utils';
import { rateLimit } from 'express-rate-limit';
import {
  ADMIN_USER_EMAIL,
  applicationStatus,
  requisitionStatus as REQUISITION_STATUS,
  roles,
} from '../utils/constants.utils';
import {
  convertToArray,
  getRequisitionProjectionAttributes,
} from '../utils/functions.utils';

const patchApplicationLimiter = rateLimit({
  windowMs: 30 * 1000,
  max: 2,
  message: {
    status: 429,
    error:
      'The reports server is currently busy due to high traffic. Please try again in 30 seconds.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
function reports() {
  const router = Router();
  const service = new ReportService();
  const requisitionService: RequisitionService = new RequisitionService();
  router.get(
    '/summary',
    async (req: Request, res: Response, next: NextFunction) => {
      const {
        page,
        pageSize,
        requisitionID,
        title,
        band,
        grade,
        businessUnit,
        hrRecruiters,
        searchQuery,
        requisitionStatus,
        createdAt,
        hiringManager,
        designation,
        location,
        client,
        project,
        tags,
        vertical,
        order = 'DESC',
        orderKey = 'requisitionID',
      }: {
        page?: number;
        pageSize?: number;
        requisitionID?: string | number;
        title?: string | number;
        band?: string;
        grade?: string;
        businessUnit?: string;
        hrRecruiters?: string[];
        searchQuery?: string | undefined;
        requisitionStatus?: string;
        createdAt?: string;
        hiringManager?: string;
        designation?: string;
        location?: string[];
        client?: string;
        project?: string;
        tags?: string[];
        vertical?: string;
        order?: string;
        orderKey?: string;
      } = req?.query ?? {
        page: null,
        pageSize: null,
        requisitionID: null,
        title: null,
        band: null,
        grade: null,
        businessUnit: null,
        hrRecruiters: null,
        searchQuery: null,
        requisitionStatus: null,
        createdAt: null,
        hiringManager: null,
        designation: null,
        location: null,
        client: null,
        project: null,
        tags: null,
        vertical: null,
        order: null,
        orderKey: null,
      };

      let { f = null }: { f?: string[] | null } = req.query;

      const filter: Record<string, any> = {};

      if (requisitionID) {
        filter.requisitionID =
          typeof requisitionID === 'string'
            ? Number(requisitionID)
            : requisitionID;
      }

      if (title) {
        filter.title = title;
      }
      if (grade) {
        filter.grade = grade;
      }

      if (band) {
        filter.band = band;
      }
      if (vertical) {
        filter.vertical = vertical;
      }
      if (businessUnit) {
        filter.businessUnit = businessUnit;
      }
      if (hrRecruiters) {
        const hrRecruitersArray = (hrRecruiters as unknown as string)
          .replace(/\[|\]|'/g, '')
          .split(',')
          .map((email) => email.trim());

        filter.hrRecruiters = { [Op.contains]: hrRecruitersArray };
      }
      if (requisitionStatus) {
        filter.requisitionStatus = requisitionStatus;
        //   console.log({ requisitionStatus });
        // } else {
        //   filter.requisitionStatus = {
        //     [Op.in]: [
        //       REQUISITION_STATUS.ACTIVE,
        //       REQUISITION_STATUS.PENDING,
        //       REQUISITION_STATUS.CLOSED,
        //     ],
        //   };
        //   console.log('No requisition status provided, using default', { filter });
      }
      if (createdAt) {
        filter.createdAt = createdAt;
      }
      if (hiringManager) {
        filter.hiringManager = hiringManager;
      }
      if (designation) {
        filter.designation = designation;
      }
      if (location) {
        const locationArray = (location as unknown as string)
          .replace(/\[|\]|'/g, '')
          .split(',')
          .map((location) => location.trim());

        filter.location = { [Op.contains]: locationArray };
      }
      if (client) {
        filter.client = client;
      }
      if (project) {
        filter.project = project;
      }
      if (tags) {
        const tagsArray = (tags as unknown as string)
          .replace(/\[|\]|'/g, '')
          .split(',')
          .map((tag) => tag.trim());

        filter.tags = { [Op.contains]: tagsArray };
      }

      const user: any = req?.user ?? '';
      const role: string = user?.role ?? '';
      const email: string = user?.email ?? '';

      try {
        const data: {
          data: IRequisition[];
          totalNumberOfRequisitions: number;
        } = await requisitionService.getRequisitionsByRole(
          role,
          email,
          page!,
          pageSize!,
          filter,
          searchQuery!,
          f as any,
          order,
          orderKey,
        );
        const requisitionData = JSON.parse(JSON.stringify(data.data));
        const requisitionIDs = requisitionData.map(
          (requisition: IRequisition) => {
            return requisition.requisitionID;
          },
        );
        if (requisitionIDs.length !== 0) {
          const { requisitions, maxInterviewRounds } =
            await service.getSummaryDataForRequisitionIDs(
              requisitionIDs,
              getRequisitionProjectionAttributes(
                f,
                safeFetchAllowedAttributesForRequisition,
              ),
            );
          requisitions.sort(
            (a: IRequisition, b: IRequisition) =>
              b.dataValues.requisitionID - a.dataValues.requisitionID,
          );

          return res.success('Successfully generated summary report', {
            data: requisitions,
            maxInterviewRounds,
            totalNumberOfRequisitions: data?.totalNumberOfRequisitions ?? 0,
          });
        } else {
          return res.error('No Requisitions found', [], 'RE-SU-1');
        }
      } catch (err) {
        next(err);
      }
    },
  );

  router.get(
    '/',
    patchApplicationLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const email: string = user?.email ?? '';
        const requisitionID: any = req.query?.requisitionID ?? null;
        const isSummaryReport =
          req?.query?.isSummaryReport === 'true' ? true : false;
        let requisitionIDs = convertToArray(requisitionID);
        requisitionIDs = requisitionIDs?.sort(
          (a, b) => parseInt(b) - parseInt(a),
        );
        let excelBuffer;

        if (requisitionIDs) {
          if (isSummaryReport) {
            excelBuffer =
              await service.getSummaryReportsForRequisitionIDs(requisitionIDs);
            res.set({
              'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Content-Disposition':
                'attachment; filename="summary-report.xlsx"',
            });
          } else {
            excelBuffer = await service.getBulkReportsV2(
              requisitionIDs,
              role,
              email,
            );
            res.set({
              'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Content-Disposition': 'attachment; filename="BulkReport.xlsx"',
            });
          }
        } else {
          return res.error('Unable to generate report', null, 'RP-GET-1');
        }

        res.send(excelBuffer);
      } catch (error) {
        next(error);
      }
    },
  );
  // router.get('/v2', async (req: Request, res: Response, next: NextFunction) => {
  //   try {
  //     const user: any = req?.user ?? '';
  //     const role: string = user?.role ?? '';
  //     const email: string = user?.email ?? '';
  //     const requisitionID: any = req.query?.requisitionID ?? null;
  //     const isSummaryReport =
  //       req?.query?.isSummaryReport === 'true' ? true : false;
  //     let requisitionIDs = convertToArray(requisitionID);
  //     requisitionIDs = requisitionIDs?.sort(
  //       (a, b) => parseInt(b) - parseInt(a),
  //     );
  //     let excelBuffer;

  //     if (requisitionIDs) {
  //       if (isSummaryReport) {
  //         excelBuffer =
  //           await service.getSummaryReportsForRequisitionIDs(requisitionIDs);
  //         res.set({
  //           'Content-Type':
  //             'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  //           'Content-Disposition': 'attachment; filename="summary-report.xlsx"',
  //         });
  //       } else {
  //         excelBuffer = await service.getBulkReportsV2(
  //           requisitionIDs,
  //           role,
  //           email,
  //         );
  //         res.set({
  //           'Content-Type':
  //             'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  //           'Content-Disposition': 'attachment; filename="BulkReport.xlsx"',
  //         });
  //       }
  //     } else {
  //       return res.error('Unable to generate report', null, 'RP-GET-1');
  //     }

  //     res.send(excelBuffer);
  //   } catch (error) {
  //     next(error);
  //   }
  // });
  router.get(
    '/backupReports',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const activeReqs = await requisitionService.getAllActiveReqs();
        const isSummaryReport = false;
        let requisitionIDs = convertToArray(activeReqs);
        requisitionIDs = requisitionIDs?.sort(
          (a, b) => parseInt(b) - parseInt(a),
        );
        let excelBuffer;

        if (requisitionIDs) {
          if (isSummaryReport) {
            excelBuffer =
              await service.getSummaryReportsForRequisitionIDs(requisitionIDs);
            res.set({
              'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Content-Disposition':
                'attachment; filename="summary-report.xlsx"',
            });
          } else {
            excelBuffer = await service.getBulkReports(
              requisitionIDs,
              roles.ADMIN,
              ADMIN_USER_EMAIL,
            );
            res.set({
              'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Content-Disposition': 'attachment; filename="BulkReport.xlsx"',
            });
          }
        } else {
          return res.error('Unable to generate report', null, 'RP-GET-1');
        }

        res.send(excelBuffer);
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/insightReport/:businessUnit',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const businessUnit = req?.params?.businessUnit || '';
        const vertical = (req?.query?.vertical as string) || null;
        const queryType = (req?.query?.queryType as string) ?? '';
        const joiningLocation = (req?.query?.joiningLocation as string) || null;
        const minExperience = (req?.query?.minExperience as string) ?? '';
        const maxExperience = (req?.query?.maxExperience as string) ?? '';
        const statusFilter = (req?.query?.statuses as string) ?? '';
        const statuses = statusFilter.split(',');
        let isTechnicalHold = false;
        //remove technical hold status from its array if it exists
        if (statuses.includes(applicationStatus.TECHNICAL_HOLD)) {
          statuses.splice(
            statuses.indexOf(applicationStatus.TECHNICAL_HOLD),
            1,
          );
          isTechnicalHold = true;
        }
        const getBussinessUnitFormatted = (businessUnitName: string) => {
          if (businessUnitName == 'AIML') return 'AI/ML';
          return businessUnitName;
        };

        if (
          [
            roles.ADMIN,
            roles.BU_OWNER,
            roles.BU_TA_HEAD,
            roles.FINANCE,
            roles.HEAD_HR,
          ].includes(role)
        ) {
          const data = await service.getInsightReportData(
            getBussinessUnitFormatted(businessUnit),
            queryType,
            joiningLocation,
            minExperience,
            maxExperience,
            statuses,
            vertical,
            isTechnicalHold,
          );
          res.send(data);
        } else {
          return res.error('Unauthorized user', [], 'RP-IR-01', 401);
        }
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/offerStatus/:businessUnit',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const businessUnit = req?.params?.businessUnit || '';
        if (
          [
            roles.ADMIN,
            roles.BU_OWNER,
            roles.BU_TA_HEAD,
            roles.FINANCE,
            roles.HEAD_HR,
          ].includes(role)
        ) {
          const data = await service.getOfferStatusReports(businessUnit);
          res.send(data);
        } else {
          return res.error('Unauthorized user', [], 'RP-OS-01', 401);
        }
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/offerDetails/:businessUnit',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const businessUnit = req?.params?.businessUnit || '';
        if (
          [
            roles.ADMIN,
            roles.BU_OWNER,
            roles.BU_TA_HEAD,
            roles.FINANCE,
            roles.HEAD_HR,
          ].includes(role)
        ) {
          const data = await service.offerStatusReport(businessUnit);
          return res.success('Fetched successfully', data);
        } else {
          return res.error('Unauthorized user', [], 'RP-OD-01', 401);
        }
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    '/joinersReport/:businessUnit',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const businessUnit = req?.params?.businessUnit || '';
        const { year, month } = (req.query as {
          year: string;
          month: string;
        }) ?? { year: '', month: '' };
        if (!year || !month || isNaN(Number(year)) || isNaN(Number(month))) {
          // return res.error(400).json({ error: "Invalid year or month provided." });
          return res.error(
            'Invalid year or month provided',
            null,
            'RP-JR-1',
            400,
          );
        }
        if (
          [
            roles.ADMIN,
            roles.BU_OWNER,
            roles.BU_TA_HEAD,
            roles.FINANCE,
            roles.HEAD_HR,
          ].includes(role)
        ) {
          const data = await service.getJoinersReportByMonthAndYear(
            businessUnit,
            month,
            year,
          );
          res.send(data);
        } else {
          return res.error('Unauthorized user', [], 'RP-OS-01', 401);
        }
      } catch (error) {
        next(error);
      }
    },
  );

  // TA - Team hiring dashboard
  router.get(
    '/taDashboard',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        const businessUnit = (req?.query?.businessUnit as string) || null;
        const emailToSearch: string | null =
          (req?.query?.email as string) || null;
        const startDate: string | null =
          (req?.query?.startDate as string) || null;
        const endDate: string | null = (req?.query?.endDate as string) || null;

        if (
          [
            roles.ADMIN,
            roles.BU_OWNER,
            roles.BU_TA_HEAD,
            roles.FINANCE,
            roles.HEAD_HR,
          ].includes(role)
        ) {
          const data = await service.getTaTeamDashboard(
            businessUnit,
            emailToSearch,
            startDate,
            endDate,
          );
          res.send(data);
        } else {
          return res.error('Unauthorized user', [], 'RP-TD-01', 401);
        }
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default reports;
