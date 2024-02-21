// candidateService.ts
import { v4 as uuidv4 } from 'uuid';
import { Candidates } from '../database/models/Candidates.models';
import  CandidateRepository from '../database/repositories/Candidate.repository';

class CandidateService {
  private repository: CandidateRepository = new CandidateRepository();
  public candidateID = uuidv4();
  public createCandidate({candidateID,name, email, phone, currentCTC, expectedCTC, noticePeriod,resumeFileKey,
    isValid,
    createdAt,
    updatedAt,
    createdBy,}:Candidates): Candidates {
   
      // Business logic for candidate creation and validation   
      const newCandidate: Candidates = {candidateID,
        name, email, phone, currentCTC, expectedCTC, noticePeriod,resumeFileKey,
        isValid,
        createdAt,
        updatedAt,
        createdBy,
      };
    // const existingCandidate = this.candidates.find(candidate => candidate.email === email || candidate.phone === phone);
    //   if (existingCandidate) {
    //     throw { status: 409, message: 'Candidate with the same email or phone exists' };
    //   }

      
      // const newCandidate = { candidateID, name, email, phone, currentCTC, expectedCTC, noticePeriod };
      //this.candidates.push(newCandidate);

      return this.repository.create(newCandidate);
    } 
  

  //logic for getting the details of the candidates

}
export default CandidateService;
