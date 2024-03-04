import RequisitionRepository from '../database/repositories/RequisitionRepository';
import { IRequisition } from '../database/models/Requisition.models';
class RequisitionService {
  private repository: RequisitionRepository = new RequisitionRepository();

 
  public getRequisitionById(requisitionID:string):Promise<IRequisition | undefined>{
    return this.repository.readById(requisitionID);
  }
  public async updateStatus(requisitionID:string,status:"APPROVED" | "REJECTED",role:string,email:string,message:string):Promise<string | IRequisition | undefined>{
    return this.repository.updateStatus(requisitionID,status,role,email,message);
  }
  public async closedStatus(requisitionID:string,status:string):Promise<string | IRequisition | undefined>{
    return this.repository.closedStatus(requisitionID,status);
  }

  public async getRequisitionsByRole(role:string,email:string,page:number,pageSize:number):Promise<IRequisition[] | undefined>{ //role is the role of user who is signing in such as HIRING_MANAGER and HR_RECRUITER only
    return this.repository.readByRole(role,email,page,pageSize);
  }

  public async create(requisitionObject:IRequisition):Promise<IRequisition>{
    return this.repository.create(requisitionObject);
  }
  public async deleteByID(requisitionID:string,email:string):Promise<IRequisition | string>{
    return this.repository.deleteByID(requisitionID,email);
  }

  public async updateByID(requisitionID:string,requisitionObject:IRequisition,email:string):Promise<IRequisition | string>{
    return this.repository.updateByID(requisitionID,requisitionObject,email);
  }

  public async assignHrRecruiter(requisitionID:string,hrRecruiter:string):Promise<IRequisition | string| undefined>{
    return this.repository.assignHrRecruiter(requisitionID,hrRecruiter);
  }
  public getDetails(role:any){
    return this.repository.getEmailAndName(role);
  }

  public getEmailAndNameOfBU(bu:any){
    return this.repository.getEmailAndName(bu);
  }

  public async getRequisitionDetails(requisitionID: string) {
    try {
      const requisitionDetails = await this.repository.readById(requisitionID);
      if (!requisitionDetails) {
        throw { statusCode: 404, message: 'Requisition with this requisition id not found' };
      }
      return requisitionDetails;
    } catch (error: any) {
      throw error; // Rethrow the custom error
    }
  }
  public async getBusinessUnitEmail(businessUnit:string){
    return this.repository.getBusinessUnitEmail(businessUnit);
  }

}

export default RequisitionService;
