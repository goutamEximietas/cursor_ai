// import { v4 as uuidv4 } from 'uuid';
import UserRepository from '../database/repositories/UserRepository';
import { ICandidates } from '../database/models/Candidates.models';
import { CandidateRepository } from '../database/repositories/Candidate.repository';

class CandidateService {
  private repository: CandidateRepository = new CandidateRepository();
  private userRepository: UserRepository=new UserRepository();

  //Create candidate
  async createCandidate({ name, email, phone, currentCTC, expectedCTC, noticePeriod, resumeFileKey,createdBy }: ICandidates) {
    try {
      // const existingCandidate = await this.repository.readByEmailPhone(email, phone);
      // console.log("adsasd"+existingCandidate)
      // if (existingCandidate) {
      //   throw { statusCode: 409, message: 'Candidate with the same email or phone exixts' };
      // }

     
      const newCandidate: ICandidates = {
        name, email, phone, currentCTC, expectedCTC, noticePeriod, resumeFileKey,createdBy
      };
      const userDetails=this.userRepository.readById((newCandidate as any).createdBy);
      if ('role' in userDetails) {
        if(userDetails.role!="HR_RECRUITER"){
          throw {statusCode:401,message:"You are not authorized to create applicant profile"}
        }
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
  async getCandidates(page: number = 1, pageSize: number = 10) {
    try {
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;

      if (startIndex < 0 || endIndex <= 0 || isNaN(page) || isNaN(pageSize)) {
        throw { statusCode: 400, message: 'Invalid pagination parameters' };
      }
      const candidateArray = await this.repository.read();
      if (!candidateArray) {
        throw { statusCode: 404, message: 'No candidates found' };
      }
      const paginatedCandidates = candidateArray?.slice(startIndex, endIndex);
      if (paginatedCandidates.length > 0 || undefined) {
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
      // const existingCandidate=await this.repository.readByEmailPhone(updatedFields.email,updatedFields.phone);
      // if (existingCandidate) {
      //   throw { statusCode: 409, message: 'Candidate with the same email or phone exixts' };
      // }
      const updatedCandidate = await this.repository.update(candidateID, updatedFields);
      return updatedCandidate;

    } catch (error: any) {
      if(error?.name==='SequelizeUniqueConstraintError'){
        throw { statusCode: 409, message: 'Candidate with the same email or phone exixts' };
      }
      throw error;
    }
  }
//delete
async deleteCandidate(candidateID: string) {
      try {
        const existingCandidate = await this.repository.readById(candidateID);
          
        if (!existingCandidate) {
          throw { statusCode: 404, message: 'Candidate with this candidate id not found' };
        }

        await this.repository.delete(candidateID);

        return { message: 'Candidate deleted successfully' };
      } catch (error: any) {
        throw error;
      }
    }
  }


export default CandidateService;
