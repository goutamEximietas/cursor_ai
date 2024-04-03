import { NextFunction, Request, Response, Router } from 'express';
import ReportService from '../services/Report.service';
import { roles } from '../utils/constants.utils';
import { errorResponse } from '../utils/response.utils';
function reports() {
  const router = Router();
  const service = new ReportService();

  router.get('/:requisitionID', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const requisitionID = req?.params?.requisitionID ?? "";
        const user: any = req?.user ?? "";
        const role: string = user?.role ?? "";
        if (role === roles.PANELIST){
          return errorResponse(res,403,"You do not have sufficient access");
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
  return router;
}

export default reports;
