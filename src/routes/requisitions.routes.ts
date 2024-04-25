import { Router, Request, Response, NextFunction } from 'express';
import { IRequisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';


function requisitions() {
    const router = Router();
  const service: RequisitionService = new RequisitionService();
    router.get('/', async (req: Request, res: Response, next: NextFunction) => { // Can be accessed by the hiring manager who has created it and by the hr-recruiter who is assigned to it
        const {
            page,
            pageSize,
            requisitionID,
            title,
            band,
            grade,
            businessUnit,
          hrRecruiters,
            searchQuery,requisitionStatus,createdAt,hiringManager
        }: { page?: number; pageSize?: number; requisitionID?: string | number; title?: string | number; band?: string; grade?: string; businessUnit?: string; hrRecruiters?: string[], searchQuery?: string | undefined,requisitionStatus?:string,createdAt?:string ,hiringManager?:string} = req?.query ?? {
          page: null, pageSize: null, requisitionID: null,
            title:null,
            band:null,
            grade:null,
            businessUnit:null,
            hrRecruiters: null,
          searchQuery:null,
          requisitionStatus:null,
          createdAt:null,hiringManager:null};

            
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
      if (hrRecruiters) {
        filter.hrRecruiters = hrRecruiters;
      }
      if(requisitionStatus){
        filter.requisitionStatus=requisitionStatus;
      }
      if(createdAt){
        filter.createdAt=createdAt;
      }
      if(hiringManager){
        filter.hiringManager=hiringManager;
      }

    
        const user: any = req?.user ??"";
        const role: string = user?.role ?? "";
        const email: string = user?.email ?? "";
        // const role:string = "HR_RECRUITER"??""; //we will get the role from the user auth token
        // const email: string = "john@example.com"??""; //email from auth token
        try {
            const data: IRequisition[] | undefined = await service.getRequisitionsByRole(role, email, page!, pageSize!,filter,searchQuery!)
            const totalNumberOfRequisitions= await service.getNumberOfRequisitions(email,role);
            // console.log(numberOfRequisitions)
            if (!data?.length)
              return res.success("No requisitions found", { data: [], totalNumberOfRequisitions });
            // return res.success('Requisitions fetched successfully',data);
            return res.success('Requisitions fetched successfully', {data,totalNumberOfRequisitions}); //use this to get the total number of requisitions
        } catch (err) {
            next(err)
        }
    });
    router.get('/all', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const data: IRequisition[] = await service.getRequisitionsByName();
        return res.success("Requisitions fetched Successfully",data,200);
      } catch (error) {
        next(error)
      }
    });


    return router;
}

export default requisitions;
