import { NextFunction, Request, Response, Router } from 'express';
import ReportService from '../services/Report.service';
import { roles } from '../utils/constants.utils';
import { errorResponse, successResponse } from '../utils/response.utils';
import { convertToArray } from '../utils/functions.utils';
function reports() {
  const router = Router();
  const service = new ReportService();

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
  //for fetching all details of requisition for finance and head_hr and for bu_owner using query
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user: any = req?.user ?? '';
      const role: string = user?.role ?? '';
      const email: string = user?.email ?? '';
      const businessUnit = req?.query?.businessUnit ?? '';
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
      } else {
        if (!businessUnit || businessUnit === '') {
          if (role === roles.HIRING_MANAGER || role === roles.HR_RECRUITER) {
            //reports need to be written here
            excelBuffer = await service.getReportsAllRequisition('', email);
            res.set({
              'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Content-Disposition':
                'attachment; filename="overall-HR-HM-report.xlsx"',
            });
          } else if (role === roles.FINANCE || role === roles.HEAD_HR) {
            excelBuffer = await service.getReportsAllRequisition('', '');
            res.set({
              'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Content-Disposition':
                'attachment; filename="overall-FIN-HEAD-report.xlsx"',
            });
          } else {
            return errorResponse(res, 403, 'You do not have sufficient access');
          }
        } else {
          if (role !== roles.BU_OWNER) {
            return errorResponse(res, 403, 'You do not have sufficient access');
          }
          excelBuffer = await service.getReportsAllRequisition(
            businessUnit as string,
            '',
          );

          res.set({
            'Content-Type':
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': 'attachment; filename="BU-report.xlsx"',
          });
        }
      }

      res.send(excelBuffer);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

export default reports;
