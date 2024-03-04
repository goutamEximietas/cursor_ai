import { ApplicationAttributes,ApplicationModel } from '../models/Application.models';
import Repository from '../repository';

class ApplicationRepository implements Repository<ApplicationAttributes, string> {
  read(): Promise<ApplicationAttributes[]|undefined> {
    throw new Error('Method not implemented.');
  }
  async readById(id: string): Promise<ApplicationAttributes | undefined> {
    const obj = await ApplicationModel.findOne({where:{uniqueApplicationID:id}});
    if(obj){
      return obj.toJSON() as ApplicationAttributes;
    }else{
      return undefined;
    }
  }
  async readByStatus(status:string,id:string): Promise<ApplicationAttributes | undefined> {
    const response = await ApplicationModel.findAll({where:{applicationStatus:status}});
    if(response){
      return response as any;
    }else{
      return undefined;
    }
  }
  async create(entity: ApplicationAttributes): Promise<ApplicationAttributes|undefined> {
    const response = await ApplicationModel.create(entity as any);
    if(response){
      return response.toJSON() as ApplicationAttributes;
    }else{
      return undefined;
    }
  }
  update(entity: ApplicationAttributes): Promise<ApplicationAttributes | undefined> {
    throw Error("Not Implemented");
  }
  async updateStatus(id: string,status:string,prevStatus:string,email:string): Promise<ApplicationAttributes | undefined> {
    const updateApplication = await ApplicationModel.update({applicationStatus:status,updatedBy:email},{where:{uniqueApplicationID:id}});
    if(updateApplication){
      return updateApplication as any;
    }else{
      return undefined;
    }
  }
  async readByRequisitionId(requisitionID:string): Promise<ApplicationAttributes | undefined>{
    const applications = await ApplicationModel.findAll({where:{requisitionID}});
    if(applications){
      return applications as any;
    }else{
      return undefined;
    }
  }
  delete(entity: ApplicationAttributes): ApplicationAttributes {
    throw new Error('Method not implemented.');
  }
  async readNumberOfApplicationsByRequisitionID(requisitionID:string): Promise<any>{
    const numberOfApplications = await ApplicationModel.count({
      where: { requisitionID }
    });
    return numberOfApplications;
  }
}

export default ApplicationRepository