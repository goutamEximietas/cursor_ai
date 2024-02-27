import { Candidates } from '../models/Candidates.models';

export class CandidateRepository {
  

  async read() {
    return Candidates.findAll({
      where: {
        isCandidateValid: true
      }
    });
  }

  async readById(candidateID: any) {
    return Candidates.findOne({
      where: {
        isCandidateValid: true,
        candidateID: candidateID
      }
    });
  }
  async readByEmailPhone(email: any, phone: any) {
    return Candidates.findOne({
      where: {
        email: email,
       phone:phone
      },
  
    });
  }


  async create(data: any) {
    return Candidates.create(data);
  }

  async update(candidateID: any, data: any) {
    const candidate = await Candidates.findOne({
      where: {
        candidateID: candidateID,
        isCandidateValid: true
      }
    });
    if (!candidate) {
      throw new Error('Candidate not found');
    }

    Object.assign(candidate, data);
    return candidate.save();
  }

  async delete(candidateID: any) {
    return Candidates.destroy({
      where: { candidateID }
    });
  }

}

// export default  CandidateRepository();



