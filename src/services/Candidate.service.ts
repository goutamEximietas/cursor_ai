// import { v4 as uuidv4 } from 'uuid';
import UserRepository from '../database/repositories/UserRepository';
import { ICandidates } from '../database/models/Candidates.models';
import { CandidateRepository } from '../database/repositories/Candidate.repository';
import { roles } from '../utils/constants.utils';

class CandidateService {
  private repository: CandidateRepository = new CandidateRepository();
  private userRepository: UserRepository=new UserRepository();

  //Create candidate
  async createCandidate({ name, email, phone,location,skills, currentCTC, expectedCTC, noticePeriod,experience, resumeFileKey,createdBy,updatedBy }: ICandidates) {
    try {    
      const newCandidate: ICandidates = {
        name, email, phone,location,skills, currentCTC, expectedCTC, noticePeriod,experience, resumeFileKey,createdBy,updatedBy
      };
      const userDetails=await this.userRepository.readById((newCandidate as any).createdBy);
      // console.log(userDetails?.role)
      if (userDetails?.role !== roles.HR_RECRUITER) {
        throw { statusCode: 401, message: "You are not authorized to create an applicant profile" };
      }
      

      return await this.repository.create(newCandidate);
    } catch (error: any) {
      if(error?.name==='SequelizeUniqueConstraintError'){
        throw { statusCode: 409, message: 'Candidate with the same email or phone exixts' };
      }
      throw error;
    }

  }
  //logic for getting the details of the individual candidate

  async getCandidateDetails(candidateID: string) {
    try {
      const candidateDetails = await this.repository.readById(candidateID);
      if (!candidateDetails) {
        throw { statusCode: 404, message: 'Candidate with this candidate id not found' };
      }
      return candidateDetails;
    } catch (error: any) {
      throw error; // Rethrow the custom error
    }
  }

  //getting all the candidates
  async getCandidates(page: number = 1, pageSize: number = 10): Promise<any> {
    try {
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;  
      if (startIndex < 0 || endIndex <= 0 || isNaN(page) || isNaN(pageSize)) {
        throw { statusCode: 400, message: 'Invalid pagination parameters' };
      }  
      const candidateArray = await this.repository.read();  
      if (!candidateArray || candidateArray.length === 0) {
        throw { statusCode: 404, message: 'No candidates found' };
      }  
      const paginatedCandidates = candidateArray.slice(startIndex, endIndex);  
      if (paginatedCandidates.length > 0) {
        return paginatedCandidates;
      } else {
        throw { statusCode: 400, message: 'No candidates found for the specified page' };
      }
    } catch (error: any) {
      throw error; // Rethrow the custom error
    }
  }
  

  //update candidate details
  async updateCandidate(candidateID: string, updatedFields: Partial<ICandidates>) {
    try {
      const userDetails=await this.userRepository.readById((updatedFields as any).updatedBy);
      // console.log(userDetails?.role)
      if (userDetails?.role !== roles.HR_RECRUITER) {
        throw { statusCode: 401, message: "You are not authorized to update an applicant profile" };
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
      // console.log(userDetails?.role)
      if (userDetails?.role !== roles.HR_RECRUITER) {
        throw { statusCode: 401, message: "You are not authorized to delete an applicant profile" };
      }
        await this.repository.deleteById(candidateID);

        return  'Candidate deleted successfully' ;
      } catch (error: any) {
        throw error;
      }
    }
  }


export default CandidateService;
