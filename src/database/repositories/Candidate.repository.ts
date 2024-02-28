import Repository from '../repository';
import { Candidates, ICandidates } from '../models/Candidates.models';

export class CandidateRepository implements Repository<ICandidates,string>{
  

  async read(): Promise<ICandidates[]> {
    const allCandidates = await Candidates.findAll({
      where: {
        isCandidateValid: true
      }
    });
    return allCandidates as any;
  }

  async readById(candidateID: any):Promise<ICandidates|undefined> {
    const candidateDetails = await Candidates.findOne({
      where: {
        isCandidateValid: true,
        candidateID: candidateID
      }
    });
    return candidateDetails as any;
  }
  async readByEmailPhone(email: any, phone: any) {
    return Candidates.findOne({
      where: {
        email: email,
       phone:phone
      },
  
    });
  }


  async create(entity: any):Promise<ICandidates> {
    const newCandidate =await Candidates.create(entity);
    return newCandidate as ICandidates;
  }
  update(entity: ICandidates): Promise<ICandidates> {
    throw new Error('Method not implemented.');
  }
  delete(entity: ICandidates): ICandidates {
    throw new Error('Method not implemented.');
  }
  async updateById(candidateID: any, entity: any):Promise<ICandidates|undefined> {
    const candidate = await Candidates.findOne({
      where: {
        candidateID: candidateID,
        isCandidateValid: true
      }
    });
    if (!candidate) {
      throw { statusCode: 404, message: 'Candidate with this candidate ID does not exist' };
      // throw new Error('Candidate not found');
    }

    Object.assign(candidate, entity);
    const updatedCandidate=await candidate.save();
    return updatedCandidate as ICandidates;
  }

  async deleteById(candidateID: any)  {
      const candidate = await Candidates.findOne({
        where: {
          candidateID,
          isCandidateValid: true
        }
      });

      if (!candidate) {
        throw { statusCode: 404, message: 'Candidate with this candidate ID does not exist' };
      }

      (candidate as any).isCandidateValid = false;
      await candidate.save();
      // return isDeleted as ICandidates;
     
    } 

  }



// export default  CandidateRepository();



