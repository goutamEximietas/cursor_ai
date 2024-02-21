import { v4 as uuidv4 } from 'uuid';
import { Candidates } from '../database/models/Candidates.models';
import CandidateRepository from '../database/repositories/Candidate.repository';

class CandidateService {
  private repository: CandidateRepository = new CandidateRepository();
  public candidateID = uuidv4();
  public createCandidate({ candidateID, name, email, phone, currentCTC, expectedCTC, noticePeriod, resumeFileKey,
    isValid,
    createdAt,
    updatedAt,
    createdBy, }: Candidates): Candidates {

    // Business logic for candidate creation and validation   
    const newCandidate: Candidates = {
      candidateID,
      name, email, phone, currentCTC, expectedCTC, noticePeriod, resumeFileKey,
      isValid,
      createdAt,
      updatedAt,
      createdBy,
    };

    const candidateArray = this.repository.read();
    console.log(candidateArray);
    const existingCandidate = candidateArray.some(candidate => candidate.email === newCandidate.email || candidate.phone === newCandidate.phone);
    if (existingCandidate) {
      throw { statusCode: 409, message: 'Candidate with the same email or phone exixts' };
    }
    return this.repository.create(newCandidate);
  }


  //logic for getting the details of the candidates

}
export default CandidateService;
