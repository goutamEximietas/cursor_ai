import { NextFunction, Request, Response, Router } from 'express';
import ReportService from '../services/Report.service';
import { roles } from '../utils/constants.utils';
import { errorResponse, successResponse } from '../utils/response.utils';
function reports() {
  const router = Router();
  const service = new ReportService();

  router.get('/:requisitionID', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requisitionID = req?.params?.requisitionID ?? "";
      const user: any = req?.user ?? "";
      const role: string = user?.role ?? "";
      if (role === roles.PANELIST) {
        return errorResponse(res, 403, "You do not have sufficient access");
      }
      const excelBuffer = await service.getReportsByRequisitionID(requisitionID);

      // Set response headers for file download
      res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="report.xlsx"',
        // 'Content-Length': excelBuffer.length.toString() // Convert to string
      });

      // Send the Excel buffer as response
      res.send(excelBuffer);
    } catch (err) {
      next(err);
    }
})

// router.get('/', async (req: Request, res: Response, next: NextFunction) => {
//   //to get the reports of a single businessunit
//   try {
//     const businessUnit = req?.query?.businessUnit ??"";
//     const excelBuffer = await service.getReportsbyBusinessUnit(businessUnit as string);
//     // return successResponse(res, 200, 'Fetched succesfully', excelBuffer);
//     res.set({
//       'Content-Type':
//         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
//       'Content-Disposition': 'attachment; filename="report.xlsx"',
//       // 'Content-Length': excelBuffer.length.toString() // Convert to string
//     });

//     // Send the Excel buffer as response
//     res.send(excelBuffer);
//   } catch (error) {
//     next(error);
//   }
// });


  //for fetching all details of requisition for finance and head_hr
  router.get('/',async(req:Request,res:Response, next:NextFunction)=>{
    try {
      const user: any = req?.user ?? "";
      const role: string = user?.role ?? "";
      if (role !== roles.FINANCE&&role!==roles.HEAD_HR) {
        return errorResponse(res, 403, "You do not have sufficient access");
      }
      const excelBuffer = await service.getReportsAllRequisition();      
       res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="report.xlsx"',
      });

      res.send(excelBuffer);
      
    } catch (error) {
      next(error);
    }
  })
  return router;
}

export default reports;
