import { Router, Request, Response, NextFunction } from 'express';
import { IRequisition } from '../database/models/Requisition.models';
import RequisitionService from '../services/Requisition.service';
import { Op } from 'sequelize';

function requisitions() {
  const router = Router();
  const service: RequisitionService = new RequisitionService();
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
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
      priority,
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
      priority?: number;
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
      priority: null,
      order: null,
      orderKey: null,
    };

    const { f = null }: { f?: string[] | null } = req.query;

    // console.log({f})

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
    if (priority) {
      filter.priority = priority;
    }

    const user: any = req?.user ?? '';
    const role: string = user?.role ?? '';
    const email: string = user?.email ?? '';
    // const role:string = "HR_RECRUITER"??""; //we will get the role from the user auth token
    // const email: string = "john@example.com"??""; //email from auth token
    try {
      const data: { data: IRequisition[]; totalNumberOfRequisitions: number } =
        await service.getRequisitionsByRole(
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
      // const totalNumberOfRequisitions = await service.getNumberOfRequisitions(
      //   email,
      //   role,
      // );
      // console.log(numberOfRequisitions)
      // if (!data?.length)
      //   return res.success('No requisitions found',[]);
      // return res.success('Requisitions fetched successfully',data);
      return res.success('Requisitions fetched successfully', data); //use this to get the total number of requisitions
    } catch (err) {
      next(err);
    }
  });
  router.get(
    '/all',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { f = null }: { f?: string[] | null } = req.query;
        const data: IRequisition[] = await service.getRequisitionsByName(
          f as any,
        );
        return res.success('Requisitions fetched Successfully', data, 200);
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}

export default requisitions;
