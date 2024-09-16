import Repository from '../repository';
import { InterviewAttributes } from '../models/Interview.models';
import { FeedbackAttributes } from '../models/Feedback.models';
import { feedbackStatus } from '../../utils/constants.utils';
import { Op, Transaction } from 'sequelize';
import { UserAttributes } from '../models/User.models';
// const Interview = require("../models/interview");
// const Feedback = require("../models/feedback")
const { Interview, Feedback, User } = require('../modelDefinitions');

export class InterviewRepository
  implements Repository<InterviewAttributes, string>
{
  create(
    entity: InterviewAttributes,
  ): Promise<InterviewAttributes | undefined> {
    throw new Error('Method not implemented.');
  }
  async update(entity: InterviewAttributes): Promise<InterviewAttributes> {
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
  async getAllInterviews(whereForInterview: any) {
    return await Interview.findAll({
      where: whereForInterview,
      order: [['createdAt', 'DESC']],
    });
  }
  async readByPanelistEmailWithWhereClause(
    panelistEmail: string,
    where: any,
  ): Promise<InterviewAttributes[]> {
    const interviews = Interview.findAll({
      where: {
        interviewers: { [Op.contains]: [panelistEmail] },
        ...where,
      },
      order: [['createdAt', 'DESC']],
    });
    return interviews as any;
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
  async createWithTransaction(
    data: any,
    transaction: any,
  ): Promise<InterviewAttributes> {
    const newInterview = await Interview.create(data, {
      transaction: transaction,
    });
    return newInterview as InterviewAttributes;
  }

  async updateById(
    InterviewID: any,
    data: any,
    transaction: any,
  ): Promise<InterviewAttributes> {
    const interview = await Interview.findOne({
      where: {
        interviewID: InterviewID,
      },

      transaction,
    });
    if (interview) {
      Object.assign(interview ?? {}, data);
      const updatedInterview = await interview?.save({
        transaction: transaction,
      });
      return updatedInterview as InterviewAttributes;
    } else {
      throw new Error('Interview not found');
    }
  }

  async deleteById(InterviewID: any, transaction: any): Promise<any> {
    const affectedRows = await Interview.destroy({
      where: { interviewID: InterviewID },
      transaction,
    });

    return affectedRows;
  }

  async deleteByIdWithoutTransaction(InterviewID: any): Promise<any> {
    const affectedRows = await Interview.destroy({
      where: { interviewID: InterviewID },
    });

    return affectedRows;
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

  async findByApplicationIDWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ): Promise<[InterviewAttributes] | []> {
    const response = await Interview.findAll({
      where: {
        applicationID,
      },
      transaction,
    });
    return (
      (JSON.parse(JSON.stringify(response)) as [InterviewAttributes]) || []
    );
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
  async getAllFeedback(id: number): Promise<FeedbackAttributes[] | undefined> {
    const feedbackDetails = Feedback.findAll({
      where: {
        applicationID: id,
      },
    });
    if (feedbackDetails) {
      return feedbackDetails as any;
    } else {
      return undefined;
    }
  }
  async getAllInterviewForRequisitionID(
    requisitionID: number,
  ): Promise<InterviewAttributes[] | undefined> {
    const allInterviews = Interview.findAll({
      where: {
        requisitionID: requisitionID,
      },
    });
    if (allInterviews) {
      return allInterviews as any;
    } else {
      return undefined;
    }
  }
  // async getAllInterviewForRequisitionIDWithoutTransaction(requisitionID: number):Promise<InterviewAttributes[] | undefined> {
  //   const allInterviews = Interview.findAll({
  //     where: {
  //       requisitionID: requisitionID
  //     },
  //   })
  //   if(allInterviews) {
  //     return allInterviews as any;
  //   } else {
  //     return undefined
  //   }
  // }

  async getDetailsOfHrRecruiter(
    email: string,
  ): Promise<UserAttributes | string> {
    const user = (await User.findOne({
      where: {
        email: email,
      },
    })) as UserAttributes | null;

    if (user === null) {
      return Promise.resolve('User with this role not found');
    }
    const userDetails = {
      name: user.name,
      email: user.email,
      role: user.role,
    };
    return userDetails as UserAttributes;
  }

  async getAllPendingFeedbacks() {
    Interview.hasOne(Feedback, { foreignKey: 'interviewID' });
    Feedback.belongsTo(Interview, { foreignKey: 'interviewID' });
    const interviewDetails = await Interview.findAll({
      include: {
        model: Feedback,
        where: { feedbackStatus: feedbackStatus?.PENDING },
        attributes: ['feedbackStatus', 'feedbackID'],
      },
      attributes: [
        'date',
        'interviewers',
        'interviewID',
        'applicationID',
        'requisitionID',
      ],
    });
    return interviewDetails;
  }
}
