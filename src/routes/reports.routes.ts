import { NextFunction, Request, Response, Router } from 'express';
import ReportService from '../services/Report.service';
import { roles } from '../utils/constants.utils';
import { errorResponse, successResponse } from '../utils/response.utils';
import {
  convertToArray,
  getRequisitionProjectionAttributes,
} from '../utils/functions.utils';
import RequisitionService from '../services/Requisition.service';
import { Op } from 'sequelize';
import { IRequisition } from '../database/models/Requisition.models';
import { safeFetchAllowedAttributesForRequisition } from '../utils/allowedAttributes.utils';
function reports() {
  const router = Router();
  const service = new ReportService();
  const requisitionService: RequisitionService = new RequisitionService();
  router.get(
    '/summary',
    async (req: Request, res: Response, next: NextFunction) => {
      // Can be accessed by the hiring manager who has created it and by the hr-recruiter who is assigned to it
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
        order: null,
        orderKey: null,
      };

      let { f = null }: { f?: string[] | null } = req.query;

      if (typeof f === 'string' && f !== 'requisitionID') {
        f = [f, 'requisitionID'];
      }

      // console.log({ f });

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
        // console.log({requisitionData})
        const requisitionIDs = requisitionData.map(
          (requisition: IRequisition) => {
            return requisition.requisitionID;
          },
        );
        // console.log({ requisitionIDs });
        if (requisitionIDs.length !== 0) {
          const { requisitions, maxInterviewRounds } =
            await service.getSummaryDataForRequisitionIDs(
              requisitionIDs,
              getRequisitionProjectionAttributes(
                f,
                safeFetchAllowedAttributesForRequisition,
              ),
            );
          // console.log({response:JSON.parse(JSON.stringify(requisitions))})
          requisitions.sort(
            (a: IRequisition, b: IRequisition) =>
              b.dataValues.requisitionID - a.dataValues.requisitionID,
          );
          // console.log({response:JSON.parse(JSON.stringify(requisitions))})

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
    '/:requisitionID',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const requisitionID = req?.params?.requisitionID ?? '';
        const user: any = req?.user ?? '';
        const role: string = user?.role ?? '';
        if (role === roles.PANELIST) {
          return errorResponse(res, 403, 'You do not have sufficient access');
        }
        const excelBuffer =
          await service.getReportsByRequisitionID(requisitionID);

        // Set response headers for file download
        res.set({
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename="report.xlsx"',
          // 'Content-Length': excelBuffer.length.toString() // Convert to string
        });

        // Send the Excel buffer as response
        res.send(excelBuffer);
      } catch (err) {
        next(err);
      }
    },
  );
  // router.get(
  //   '/summary',
  //   async (req: Request, res: Response, next: NextFunction) => {
  //     try {
  //       const user: any = req?.user ?? '';
  //       const role: string = user?.role ?? '';
  //       const email: string = user?.email ?? '';
  //       const requisitionID: any = req.query?.requisitionID ?? null;
  //       let requisitionIDs = convertToArray(requisitionID);
  //       requisitionIDs = requisitionIDs?.sort(
  //         (a, b) => parseInt(a) - parseInt(b),
  //       );
  //       if (requisitionIDs) {
  //         const response =
  //           await service.getSummaryDataForRequisitionIDs(requisitionIDs);
  //         // console.log({response})
  //         return res.success('Successfully generated summary report', response);
  //       } else {
  //         return res.error('No RequisitionIDs inputted', [], 'RE-SU-1');
  //       }
  //     } catch (error) {
  //       next(error);
  //     }
  //   },
  // );
  //for fetching all details of requisition for finance and head_hr and for bu_owner using query
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user: any = req?.user ?? '';
      const role: string = user?.role ?? '';
      const email: string = user?.email ?? '';
      // const businessUnit = req?.query?.businessUnit ?? '';
      const requisitionID: any = req.query?.requisitionID ?? null;
      // console.log(req.query.isSummaryReport)
      const isSummaryReport =
        req?.query?.isSummaryReport === 'true' ? true : false;
      // console.log({isSummaryReport})
      let requisitionIDs = convertToArray(requisitionID);
      requisitionIDs = requisitionIDs?.sort(
        (a, b) => parseInt(a) - parseInt(b),
      );
      // console.log({requisitionIDs})
      let excelBuffer;
      // console.log({requisitionIDs})

      if (requisitionIDs) {
        // console.log({ requisitionIDs });
        if (isSummaryReport) {
          excelBuffer =
            await service.getSummaryReportsForRequisitionIDs(requisitionIDs);
          res.set({
            'Content-Type':
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': 'attachment; filename="summary-report.xlsx"',
          });
        } else {
          excelBuffer = await service.getBulkReports(
            requisitionIDs,
            role,
            email,
          );
          // console.log(excelBuffer)
          res.set({
            'Content-Type':
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': 'attachment; filename="BulkReport.xlsx"',
          });
        }
      }
      //  else {
      //   if (!businessUnit || businessUnit === '') {
      //     if (role === roles.HIRING_MANAGER || role === roles.HR_RECRUITER) {
      //       //reports need to be written here
      //       excelBuffer = await service.getReportsAllRequisition('', email);
      //       res.set({
      //         'Content-Type':
      //           'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      //         'Content-Disposition':
      //           'attachment; filename="overall-HR-HM-report.xlsx"',
      //       });
      //     } else if (role === roles.FINANCE || role === roles.HEAD_HR) {
      //       excelBuffer = await service.getReportsAllRequisition('', '');
      //       res.set({
      //         'Content-Type':
      //           'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      //         'Content-Disposition':
      //           'attachment; filename="overall-FIN-HEAD-report.xlsx"',
      //       });
      //     } else {
      //       return errorResponse(res, 403, 'You do not have sufficient access');
      //     }
      //   } else {
      //     if (role !== roles.BU_OWNER) {
      //       return errorResponse(res, 403, 'You do not have sufficient access');
      //     }
      //     excelBuffer = await service.getReportsAllRequisition(
      //       businessUnit as string,
      //       '',
      //     );

      //     res.set({
      //       'Content-Type':
      //         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      //       'Content-Disposition': 'attachment; filename="BU-report.xlsx"',
      //     });
      //   }
      // }
      else {
        return res.error('Unable to generate report', null, 'RP-GET-1');
      }

      res.send(excelBuffer);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

export default reports;
