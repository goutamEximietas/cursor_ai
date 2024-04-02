// import { Interview } from '../models/Interview.models';
import {
  ApplicationAttributes,
  FilterInterface,
} from '../models/Application.models';
// const ApplicationModel =  require("../models/application")
const {
  Application: ApplicationModel,
  Feedback,
} = require('../modelDefinitions');
import Repository from '../repository';
// const Feedback =  require("../models/feedback")
class ApplicationRepository
  implements Repository<ApplicationAttributes, string>
{
  read(): Promise<ApplicationAttributes[] | undefined> {
    throw new Error('Method not implemented.');
  }
  async readById(id: string): Promise<ApplicationAttributes | undefined> {
    const application = await ApplicationModel.findOne({
      where: { applicationID: id },
    });
    if (application) {
      return application as any;
    } else {
      return undefined;
    }
  }
  async readByStatus(
    status: string,
    page: number,
    pageSize: number,
    condition: FilterInterface,
  ): Promise<ApplicationAttributes | undefined> {
    let paginatedData = [];
    const offset = page * pageSize;
    paginatedData = await ApplicationModel.findAll({
      limit: pageSize,
      offset: offset,
      where: { applicationStatus: status, ...condition },
      order: [['createdAt', 'ASC']],
    });
    if (paginatedData) {
      return paginatedData as any;
    } else {
      return undefined;
    }
  }
  async create(
    entity: ApplicationAttributes,
  ): Promise<ApplicationAttributes | undefined> {
    try {
      const response = await ApplicationModel.create(entity as any);
      if (response) {
        return response.toJSON() as ApplicationAttributes;
      } else {
        return undefined;
      }
    } catch (err) {
      console.log({ err });
      return undefined;
    }
  }
  update(
    entity: ApplicationAttributes,
  ): Promise<ApplicationAttributes | undefined> {
    throw Error('Not Implemented');
  }
  async updateStatus(
    id: string,
    status: string,
    email: string,
  ): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update(
      { applicationStatus: status, updatedBy: email },
      { where: { applicationID: id } },
    );
    if (updateApplication) {
      return updateApplication as any;
    } else {
      return undefined;
    }
  }
  async readByRequisitionId(
    requisitionID: string,
    page: number,
    pageSize: number,
  ): Promise<ApplicationAttributes | undefined> {
    let paginatedData = [];
    const offset = page * pageSize;
    paginatedData = await ApplicationModel.findAll({
      limit: pageSize,
      offset: offset,
      where: { requisitionID },
      order: [['createdAt', 'ASC']],
    });
    if (paginatedData) {
      return paginatedData as any;
    } else {
      return undefined;
    }
  }

  async readByRequisitionIdAndFilter(
    page: number,
    pageSize: number,
    condition: FilterInterface,
  ): Promise<ApplicationAttributes[] | undefined> {
    let paginatedData = [];
    const offset = page * pageSize;
    paginatedData = await ApplicationModel.findAll({
      limit: pageSize,
      offset: offset,
      where: {
        ...condition,
      },
      order: [['createdAt', 'ASC']],
    });
    if (paginatedData) {
      return paginatedData as any;
    } else {
      return undefined;
    }
  }

  delete(entity: ApplicationAttributes): ApplicationAttributes {
    throw new Error('Method not implemented.');
  }

  async getApplicantDetailsById(
    applicationID: number,
  ): Promise<{ name: string | undefined; resumeFileKey: JSON | undefined }> {
    const application = await ApplicationModel.findOne({
      where: { applicationID },
    });

    if (application) {
      const appAttributes = application.toJSON() as ApplicationAttributes;
      return {
        name: appAttributes.name,
        resumeFileKey: appAttributes.resumeFileKey as any,
      };
    } else {
      return {
        name: undefined,
        resumeFileKey: undefined,
      };
    }
  }
  async readNumberOfApplicationsByRequisitionID(
    requisitionID: string,
  ): Promise<any> {
    const numberOfApplications = await ApplicationModel.count({
      where: { requisitionID },
    });
    return numberOfApplications;
  }
  async readAllApplicationsAndFeedbacksByRequisitionID(
    requisitionID: string,
  ): Promise<any> {
    try {
      const data = await ApplicationModel.findAll({
        where: { requisitionID: Number(requisitionID) },
        attributes: ['applicationID', 'name', 'applicationStatus'],
        include: [
          
          {
            model: Feedback,  
            attributes: ['roundName', 'overallRemarks', 'feedbackStatus'],
            required: true,
            as:'Feedback',
            all:true,
            where: {
              // can add additional conditiosn if needed
            },
          },
        ],
      });
      console.log({ data:data[0].dataValues });
      return data;
    } catch (err) {
      console.log({ err });
      return '';
    }
  }
}

export default ApplicationRepository;
