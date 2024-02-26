import {  Sequelize } from 'sequelize';
require('dotenv').config();
import { Candidates } from '../models/Candidates.models';

const sequelize = new Sequelize({
  dialect: 'postgres', // or 'mysql', 'sqlite', etc.
  host: 'localhost',    // your database host
  username: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
});

const CandidateModel = Candidates(sequelize);

export class CandidateRepository {

  async read() {
    return CandidateModel.findAll({
      where: {
        isCandidateValid: true
      }
    });
  }

  async readById(candidateID: any) {
    return CandidateModel.findOne({
      where: {
        isCandidateValid: true,
        candidateID: candidateID
      }
    });
  }
  async readByEmailPhone(email: any, phone: any) {
    return CandidateModel.findOne({
      where: {
        email: email,
       phone:phone
      },
  
    });
  }


  async create(data: any) {
    return CandidateModel.create(data);
  }

  async update(candidateID: any, data: any) {
    const candidate = await CandidateModel.findOne({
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
    return CandidateModel.destroy({
      where: { candidateID }
    });
  }

}

// export default  CandidateRepository();



