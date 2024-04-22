import { Op } from 'sequelize';
import { ICandidates } from '../models/Candidates.models';
import Repository from '../repository';
// const Candidates = require("../models/candidates")
const { Candidate: Candidates ,  Application,
} = require("../modelDefinitions")

export class CandidateRepository implements Repository<ICandidates, string>{


  async read(): Promise<ICandidates[]> {
    const allCandidates = await Candidates.findAll({
      where: {
        isCandidateValid: true
      }
    });
    return allCandidates as any;
  }

  async readById(candidateID: any): Promise<ICandidates | undefined> {
    const candidateDetails = await Candidates.findOne({
      where: {
        isCandidateValid: true,
        candidateID: candidateID
      }
    });
    return candidateDetails as any;
  }
  async readByEmailPhone(email: string, phone: string): Promise<ICandidates | undefined> {

    const candidateDetails = await Candidates.findOne({
      where: {
        [Op.or]: [
          {
            email: email.trim()
          },
          {
            phone: JSON.stringify({
              countryCode: "+91",
              number: phone.trim()
            })
          }
        ]
      },
    });
    return candidateDetails as any;
  }


  async create(entity: any): Promise<ICandidates> {
    const newCandidate = await Candidates.create(entity);
    return newCandidate as ICandidates;
  }
  update(entity: ICandidates): Promise<ICandidates> {
    throw new Error('Method not implemented.');
  }
  delete(entity: ICandidates): ICandidates {
    throw new Error('Method not implemented.');
  }
  async updateById(candidateID: any, entity: any): Promise<ICandidates | undefined> {
    const candidate = await Candidates.findOne({
      where: {
        candidateID: candidateID,
        isCandidateValid: true
      }
    });

    Object.assign(candidate ?? {}, entity);
    const updatedCandidate = await candidate?.save();
    return updatedCandidate as ICandidates;
  }

  async deleteById(candidateID: any) {
    const candidate = await Candidates.findOne({
      where: {
        candidateID,
        isCandidateValid: true
      }
    });

    if (!candidate) {
      throw { statusCode: 500, message: 'Candidate with this candidate ID does not exist' };
    }

    (candidate as any).isCandidateValid = false;
    await candidate.save();
    // return isDeleted as ICandidates;

  }
  async getCandidatesAndApplications(candidateID: any): Promise<ICandidates | undefined> {
    const candidateDetails =await Candidates.findOne({
      where: {
        candidateID,
        isCandidateValid: true
      }
    });
    if (!candidateDetails) {
      throw { statusCode: 500, message: 'Candidate with this candidate ID does not exist' };
    }
    const applications = await Application.findAll({
      where: {
          candidateID: candidateID
      }
  });    
    return {...candidateDetails?.dataValues,applications} as any;
  }

}



// export default  CandidateRepository();



