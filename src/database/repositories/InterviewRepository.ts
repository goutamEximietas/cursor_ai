import Repository from '../repository';
import {InterviewAttributes } from '../models/Interview.models';
import {  FeedbackAttributes } from '../models/Feedback.models';
import { feedbackStatus } from '../../utils/constants.utils';
import { Op } from 'sequelize';
// const Interview = require("../models/interview");
// const Feedback = require("../models/feedback")
const { Interview, Feedback } = require("../modelDefinitions")


export class InteviewRepository
  implements Repository<InterviewAttributes, string>
{
  async update(
    entity: InterviewAttributes,
  ): Promise<InterviewAttributes> {
    const interviewDetails = await Interview.findOne({
      where: {
        interviewID: entity.interviewID,
      },
    });
    return interviewDetails as InterviewAttributes;
  }
  delete(entity: InterviewAttributes): InterviewAttributes {
    throw new Error('Method not implemented.');
  }

  async read(): Promise<InterviewAttributes[]> {
    const allInterview = await Interview.findAll();
    return allInterview as any;
  }

  async readById(interviewID: any): Promise<InterviewAttributes | undefined> {
    const interviewDetails = await Interview.findOne({
      where: {
        interviewID: interviewID,
      },
    });
    return interviewDetails as any;
  }
  async readByPanelistEmail(
    panelistEmail: string,
  ): Promise<InterviewAttributes[]> {
    const interviews = Interview.findAll({
      where: {
        interviewers: { [Op.contains]: [panelistEmail] },
      },
      order: [['createdAt', 'DESC']],
    });
    return interviews as any;
  }

  async create(data: any): Promise<InterviewAttributes> {
    const newFeedback = await Interview.create(data);
    return newFeedback as InterviewAttributes;
  }

  async updateById(InterviewID: any, data: any): Promise<InterviewAttributes> {
    const interview = await Interview.findOne({
      where: {
        interviewID: InterviewID,
      },
    });

    Object.assign(interview ?? {}, data);
    const updatedInterview = await interview?.save();
    return updatedInterview as InterviewAttributes;
  }

  async deleteById(InterviewID: any) {
    return Interview.destroy({
      where: { InterviewID },
    });
  }

  async findByApplicationID(
    applicationID: string,
  ): Promise<InterviewAttributes | undefined> {
    const response = await Interview.findAll({
      where: {
        applicationID: applicationID,
      },
    });
    if (response) {
      return response as any;
    } else {
      return undefined;
    }
  }
  async findInterviewByEmail(
    email: string,
    applicationID: string,
  ): Promise<InterviewAttributes | undefined> {
    const response = await Interview.findAll({
      where: {
        applicationID: applicationID,
        interviewers: { [Op.contains]: [email] },
      },
    });
    if (response) {
      return response as any;
    } else {
      return undefined;
    }
  }
  async readFeedbackByInterviewId(
    interviewID: number,
  ): Promise<FeedbackAttributes | undefined> {
    const response = await Feedback.findOne({
      where: {
        interviewID: interviewID,
      },
    });
    if (response) {
      return response as any;
    } else {
      return {};
    }
  }
  async getFeedbackPending(
    id: string,
  ): Promise<FeedbackAttributes | undefined> {
    const feedbackDetails = Feedback.findOne({
      where: {
        applicationID: id,
        feedbackStatus: feedbackStatus.PENDING,
      },
    });
    if (feedbackDetails) {
      return feedbackDetails as any;
    } else {
      return undefined;
    }
  }

  // async updateFeedback(data: FeedbackAttributes) {
  //   const feedbackDetails = await Feedback.findOne({
  //     where: {
  //       applicationID: data.applicationID,
  //       interviewID: data.interviewID,
  //     },
  //   });

  //   if (feedbackDetails) {
  //     const updatedDetails = await feedbackDetails?.save();
  //     return updatedDetails;
  //   } else {
  //     return undefined;
  //   }
  // }
  async getInterviewById(id: string): Promise<InterviewAttributes | undefined> {
    const interviewDetails = Interview.findOne({
      where: {
        interviewID: id,
      },
    });
    if (interviewDetails) {
      return interviewDetails as any;
    } else {
      return undefined;
    }
  }
  async getAllFeedback(id:number): Promise<FeedbackAttributes[] | undefined>  {
    const feedbackDetails = Feedback.findAll({
      where:{
        applicationID:id
      }
    })
    if(feedbackDetails){
      return feedbackDetails as any;
    }else{
      return undefined;
    }
  }
}  
