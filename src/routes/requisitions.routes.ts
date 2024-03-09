import { Router, Request, Response, NextFunction } from 'express';
import { IRequisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';


function requisitions() {
    const router = Router();
    const service = new RequisitionService();
    router.get('/', async (req: Request, res: Response, next: NextFunction) => { // Can be accessed by the hiring manager who has created it and by the hr-recruiter who is assigned to it
        const {
            page = 1,
            pageSize = 10,
            requisitionID,
            title,
            band,
            grade,
            businessUnit,
            hrRecruiter
          }: { page?: number; pageSize?: number; requisitionID?: string|number; title?: string|number; band?: string; grade?: string;businessUnit?:string; hrRecruiter?: string } = req?.query??{page:1,pageSize:10,requisitionID:null,
            title:null,
            band:null,
            grade:null,
            businessUnit:null,
            hrRecruiter:null};

            
      const filter: Record<string, any> = {};
      
      if (requisitionID) {
        filter.requisitionID = typeof requisitionID === 'string' ? Number(requisitionID) : requisitionID;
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
      if (hrRecruiter) {
        filter.hrRecruiter = hrRecruiter;
      }
    
        const user: any = req?.user ??"";
        const role: string = user?.role ?? "";
        const email: string = user?.email ?? "";
        // const role:string = "HR_RECRUITER"??""; //we will get the role from the user auth token
        // const email: string = "john@example.com"??""; //email from auth token
        try {
            const data: IRequisition[] | undefined = await service.getRequisitionsByRole(role, email, page, pageSize,filter)
            if (!data?.length)
                return res.success("No requisitions found", []);
            return res.success('Requisitions fetched successfully', data);
        } catch (err) {
            next(err)
        }
    });



    return router;
}

export default requisitions;
