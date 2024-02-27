
import { Interview } from '../models/Interview.models';
export class InteviewRepository {

    async read() {
      return Interview.findAll();
    }
  
    async readById(interviewID: any) {
      return Interview.findOne({
        where: {
          interviewID: interviewID
        }
      });
    }
    async readByPannelistEmail(panalistEmail: string) {
        return Interview.findAll({
          where: {
            interviewer: panalistEmail,
          },
        });
    }
  
    async create(data: any) {
      return Interview.create(data);
    }
  
    async update(InterviewID: any, data: any) {
      const interview = await Interview.findOne({
        where: {
          interviewID: InterviewID
        }
      });
      if (!interview) {
        throw new Error('Interview not found');
      }
  
      Object.assign(interview, data);
      return interview.save();
    }
  
    async delete(InterviewID: any) {
      return Interview.destroy({
        where: { InterviewID }
      });
    }

    async findByApplicationID(applicationID: string) {
        return Interview.findOne({
          where: {
            applicationID: applicationID,
          },
        });
      }
}  
