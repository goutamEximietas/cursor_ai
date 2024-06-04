// import { v4 as uuidv4 } from 'uuid';
import UserRepository from '../database/repositories/UserRepository';
import { ICandidates } from '../database/models/Candidates.models';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import { roles } from '../utils/constants.utils';
import { Op } from 'sequelize';
// const dbDetails = require("../../models/index.js")
// const sequelize=dbDetails.sequelize;
// import { InteviewRepository } from '../database/repositories/InterviewRepository';

class CandidateService {
  private repository: CandidateRepository = new CandidateRepository();
  private userRepository: UserRepository=new UserRepository();
  // private interviewRepository: InteviewRepository = new InteviewRepository();

  //Create candidate
  async createCandidate({ name, email, phone, permanentLocation, currentLocation, skills, currentCTC, expectedCTC, noticePeriod, experience, resumeFileKey, createdBy, updatedBy,requisitions,candidateStatus }: ICandidates) {
    try {    
      const newCandidate: ICandidates = {
        name, email, phone, permanentLocation, currentLocation, skills, currentCTC, expectedCTC, noticePeriod, experience, resumeFileKey, createdBy, updatedBy,candidateStatus,requisitions
      };
      const userDetails = await this.userRepository.readById((newCandidate as any).createdBy);
      if (userDetails?.role !== roles.HR_RECRUITER) {
        throw { statusCode: 401, message: "You are not authorized to create an applicant profile" };
      }
      

      return await this.repository.create(newCandidate);
    } catch (error: any) {
      if(error?.name==='SequelizeUniqueConstraintError'){
        throw { statusCode: 409, message: 'Candidate with the same email or phone exists' };
      }
      throw error;
    }

  }
  async createCandidateWithTransaction({ name, email, phone, permanentLocation, currentLocation, skills, currentCTC, expectedCTC, noticePeriod, experience, resumeFileKey, createdBy, updatedBy,requisitions,candidateStatus }: ICandidates,transaction:any) {
    try {    
      const newCandidate: ICandidates = {
        name, email, phone, permanentLocation, currentLocation, skills, currentCTC, expectedCTC, noticePeriod, experience, resumeFileKey, createdBy, updatedBy,candidateStatus,requisitions
      };
      const userDetails = await this.userRepository.readById((newCandidate as any).createdBy);
      if (userDetails?.role !== roles.HR_RECRUITER) {
        throw { statusCode: 401, message: "You are not authorized to create an applicant profile" };
      }
      

      return await this.repository.createWithTransaction(newCandidate,transaction);
    } catch (error: any) {
      if(error?.name==='SequelizeUniqueConstraintError'){
        throw { statusCode: 409, message: 'Candidate with the same email or phone exists' };
      }
      throw error;
    }

  }
  async getCandidateDetailsByEmailPhone(input: string){
    try {
      const details=await this.repository.readByEmailPhone(input, input);
      return details;
    } catch (error: any) {
      throw error;
    }
  }
  //logic for getting the details of the individual candidate

  async getCandidateDetails(candidateID: string) {
    try {
      const candidateDetails = await this.repository.readById(candidateID);
      return candidateDetails;
    } catch (error: any) {
      throw error; // Rethrow the custom error
    }
  }

  //getting all the candidates
  async getCandidates(page: number = 0, pageSize: number = 10, filters: Record<string, any> = {}): Promise<any> {
    try {
      const startIndex = (page) * pageSize;
      const endIndex = startIndex + pageSize;

      if (startIndex < 0 || endIndex <= 0 || isNaN(page) || isNaN(pageSize)) {
        return [];
      }

      const candidateArray = await this.repository.read();

      if (!candidateArray || candidateArray.length === 0) {
        return {data:[],totalNumberOfCandidates:0};
      }
      // console.log(filters)

      // Apply filtering 
      const filteredCandidates = candidateArray.filter(candidate => {
        return Object.entries(filters).every(([key, value]) => {
          if (key === 'minExperience') {
            return candidate.experience as any >= value;
          } else if (key === 'maxExperience') {
            return candidate.experience as any <= value;
          } else if(key === 'noticePeriod'){
            return candidate.noticePeriod as any >= value;  //to show the candidates having notice period greater than the inputted value
          } else if (key === 'skills') {
            const skillsArray = JSON.parse(value);
            return skillsArray.every((skill: string) => (candidate.skills as string[]).includes(skill));
          } else {
            return candidate[key as keyof typeof candidate] === value;
          }
        });
      });
      const totalNumberOfCandidates = candidateArray.length
      const data = filteredCandidates.slice(startIndex, endIndex);

      return {data,totalNumberOfCandidates};
    } catch (error: any) {
      throw error; 
    }
  }
  

  //update candidate details
  async updateCandidate(candidateID: string, updatedFields: Partial<ICandidates>) {
    try {
      const userDetails=await this.userRepository.readById((updatedFields as any).updatedBy);
      if (userDetails?.role !== roles.HR_RECRUITER) {
        throw { statusCode: 401, message: "You are not authorized to update an applicant profile" };
      }
      const candidate = await this.repository.readById(candidateID)
      if (!candidate) {
        throw { statusCode: 500, message: 'Candidate with this candidateID doesnot exist' }
      }
      const updatedCandidate = await this.repository.updateById(candidateID, updatedFields);
      return updatedCandidate;

    } catch (error: any) {
      if(error?.name==='SequelizeUniqueConstraintError'){
        throw { statusCode: 409, message: 'Candidate with the same email or phone exixts' };
      }
      throw error;
    }
  }
  
//delete
async deleteCandidate(candidateID: string,updatedBy: string) {
      try {
      const userDetails=await this.userRepository.readById(updatedBy);
      if (userDetails?.role !== roles.HR_RECRUITER) {
        throw { statusCode: 401, message: "You are not authorized to delete an applicant profile" };
      }
        await this.repository.deleteById(candidateID);

        return  'Candidate deleted successfully' ;
      } catch (error: any) {
        throw error;
      }
    }

    async getCandidateAndApplications(candidateID: string) {
      try {
        const candidateDetails = await this.repository.getCandidatesAndApplications(candidateID);
        if(candidateDetails){
          candidateDetails.phone = JSON.parse(candidateDetails?.phone as any);
          candidateDetails.resumeFileKey = JSON.parse(candidateDetails?.resumeFileKey as any);
          return candidateDetails;
        }

      } catch (error: any) {
        throw error; // Rethrow the custom error
      }
    }

    async updateRequisitionsOfCandidate(candidateID:number,requisitionID:number,email:string){ //to add requisitionID in candidate and update status
      try{
        const candidateDetails = await this.repository.readById(candidateID);
        // console.log(candidateDetails)
        if(!candidateDetails)
            throw('Candidate with this ID does not exist');
        const updatedCandidateDetails = await this.repository.updateStatusAndRequisitionsInCandidate(candidateID,requisitionID as any,email)
        return updatedCandidateDetails
      }catch(error){
        throw error;
      }
    }
    async updateRequisitionStatusOfCandidateAsPending(candidateID:number,email:string){ 
      try{
        const candidateDetails = await this.repository.readById(candidateID);
        // console.log(candidateDetails)
        if(!candidateDetails)
            throw('Candidate with this ID does not exist');
        const updatedCandidateDetails = await this.repository.updateRequisitionStatusOfCandidateAsPending(candidateID,email)
        return updatedCandidateDetails
      }catch(error){
        throw error;
      }
    }

    async getAllCandidates(page: number,pageSize: number,filters: Record<string, any> = {},searchQuery: any,attributes:string[]): Promise<any> {
      try {
        // console.log({page,pageSize,filters,searchQuery})
        let paginatedData: ICandidates[] = [];
        if (!page || !pageSize) {
          let where = {};
          where = {
            isCandidateValid: true,
          };
          if (searchQuery) {
            where = {
              [Op.and]: [
                { ...where },
                {
                  [Op.or]: [
                    { candidateID: parseInt(searchQuery, 10) || null },
                    { name: { [Op.iLike]: `%${searchQuery}%` } },
                    { email: { [Op.iLike]: `%${searchQuery}%` } },
                    { 'phone.number': { [Op.iLike]: `%${searchQuery}%` } },
                    // sequelize.where('phone.number', {
                      // [Op.iLike]: `%${searchQuery}%`}), 
                    { currentLocation: { [Op.iLike]: `%${searchQuery}%` } },
                    { permanentLocation: { [Op.iLike]: `%${searchQuery}%` } },
                  ],
                },
              ],
            };
          }
          paginatedData = await this.repository.findAllCandidatesWithoutPagination(
            where,attributes
          );
        } else {
          let where = {};
          const limit = pageSize;
          const offset = page * pageSize;
          where = {
            [Op.and]: [{ isCandidateValid: true }, filters],
          };
          paginatedData = await this.repository.findCandidatesWithWhereClause(
            limit,
            offset,
            where,attributes
          );
        }
        const totalNumberOfCandidates = await this.repository.getNumberOfCandidates()
        return {data:paginatedData,totalNumberOfCandidates};
      } catch (error: any) {
        throw error;
      }
    } 

  }


export default CandidateService;