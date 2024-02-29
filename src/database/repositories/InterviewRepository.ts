import Repository from '../repository';
import { Interview,InterviewAttributes } from '../models/Interview.models';

export class InteviewRepository implements Repository<InterviewAttributes,string>{
    update(entity: InterviewAttributes): Promise<InterviewAttributes | undefined> {
      throw new Error('Method not implemented.');
    }
    delete(entity: InterviewAttributes): InterviewAttributes {
      throw new Error('Method not implemented.');
    }

    async read(): Promise<InterviewAttributes[]> {
      const allInterview=await Interview.findAll();
      return allInterview as any;
    }
  
    async readById(interviewID: any):Promise<InterviewAttributes|undefined> {
      const interviewDetails = await Interview.findOne({
        where: {
          interviewID: interviewID
        }
      });
      return interviewDetails as any;
    }
    async readByPannelistEmail(panalistEmail: string) {
        return Interview.findAll({
          where: {
            interviewer: panalistEmail,
          },
        });
    }
  
    async create(data: any):Promise<InterviewAttributes> {
      const newFeedback =await Interview.create(data);
      return newFeedback as any;
    }
  
    async updateById(InterviewID: any, data: any):Promise<InterviewAttributes|undefined> {
      const interview = await Interview.findOne({
        where: {
          interviewID: InterviewID
        }
      });
      if (!interview) {
        throw {statusCode: 404, message:'Interview not found'};
      }
  
      Object.assign(interview, data);
      const updatedInterview=await interview.save();
      return updatedInterview as InterviewAttributes;
    }
  
    async deleteById(InterviewID: any) {
      return Interview.destroy({
        where: { InterviewID }
      });
    }

    async findByApplicationID(applicationID: string) {
        return Interview.findAll({
          where: {
            applicationID: applicationID,
          },
        });
    }
}  
