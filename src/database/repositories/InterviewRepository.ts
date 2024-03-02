import Repository from '../repository';
import { Interview,InterviewAttributes } from '../models/Interview.models';
import { Feedback } from '../models/Feedback.models';
import { feedbackStatus } from '../../utils/constants.utils';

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

    async findByApplicationID(applicationID: string):Promise<InterviewAttributes|undefined> {
        const response = await Interview.findAll({
          where: {
            applicationID: applicationID,
          },
        });
        if(response){
          return (response as any);
        }else{
          return undefined;
        }
      }
    async findByApplicationIDAndStatus(applicationID:string,status:string){
      return Interview.findAll
    }
    async findInterviewByEmail(email:string,applicationID:string):Promise<InterviewAttributes|undefined>{
      const response = Interview.findAll({
        where:{
          applicationID:applicationID,
          interviewer:email
        }
      })
      if(response){
        return (response as any);
      }else{
        return undefined;
      }
    }
    async readFeedbackByInterviewId(interviewID:string):Promise<InterviewAttributes|undefined>{
      const response = Feedback.findOne({
        where:{
          interviewID:interviewID
        }
      })
      if(response){
        return (response as any);
      }else{
        return undefined;
      }
    }
    async getFeedbackPending(id:string):Promise<InterviewAttributes|undefined>{
      const feedbackDetails = Feedback.findOne({
        where:{
          applicationID:id,
          feedbackStatus:feedbackStatus.PENDING
        }
      })
      if(feedbackDetails){
        return feedbackDetails as any;
      }else{
        return undefined;
      }
    }
    async getInterviewById(id:string):Promise<InterviewAttributes|undefined>{
      const interviewDetails = Interview.findOne({
        where:{
          interviewID:id
        }
      })
      if(interviewDetails){
        return interviewDetails as any;
      }else{
        return undefined;
      }
    }
}  
