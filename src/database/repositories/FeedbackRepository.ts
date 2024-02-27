
import { Feedback } from '../models/Feedback.models';

export class FeedbackRepository {

    async read() {
      return Feedback.findAll();
    }
  
    async readById(feedbackID: any) {
      return Feedback.findOne({
        where: {
          feedbackID: feedbackID
        }
      });
    }
  
  
    async create(data: any) {
      return Feedback.create(data);
    }
  
    async update(FeedbackID: any, data: any) {
      const feedback = await Feedback.findOne({
        where: {
          feedbackID: FeedbackID
        }
      });
      if (!feedback) {
        throw new Error('Feedback not found');
      }
  
      Object.assign(feedback, data);
      return feedback.save();
    }
  
    async delete(FeedbackID: any) {
      return Feedback.destroy({
        where: { FeedbackID }
      });
    }
}  
