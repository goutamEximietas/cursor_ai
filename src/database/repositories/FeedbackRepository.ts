import Repository from '../repository';
import { FeedbackAttributes } from '../models/Feedback.models';
import {
  AUTOMATICALLY_SUBMITTED,
  feedbackStatus,
} from '../../utils/constants.utils';
import { Op, Transaction } from 'sequelize';
// const Feedback = require("../models/feedback")
const { Feedback, Interview, Application } = require('../modelDefinitions');

export class FeedbackRepository
  implements Repository<FeedbackAttributes, string>
{
  create(entity: FeedbackAttributes): Promise<FeedbackAttributes | undefined> {
    throw new Error('Method not implemented.');
  }
  update(entity: FeedbackAttributes): Promise<FeedbackAttributes | undefined> {
    throw new Error('Method not implemented.');
  }
  delete(entity: FeedbackAttributes): FeedbackAttributes {
    throw new Error('Method not implemented.');
  }

  async read(): Promise<FeedbackAttributes[]> {
    const allFeedback = await Feedback.findAll();
    return allFeedback as any;
  }

  async readById(feedbackID: any): Promise<FeedbackAttributes | undefined> {
    const feedbackDetails = await Feedback.findOne({
      where: {
        feedbackID: feedbackID,
      },
    });
    return feedbackDetails as any;
  }
  async findByInterviewId(id: any): Promise<FeedbackAttributes> {
    const feedback = await Feedback.findOne({
      where: {
        interviewID: id,
      },
    });
    return feedback as any;
  }

  async findByInterviewIdWithTransaction(
    interviewID: number,
    transaction: Transaction,
  ): Promise<FeedbackAttributes> {
    const feedback = await Feedback.findOne({
      where: {
        interviewID,
      },
      transaction,
    });
    return JSON.parse(JSON.stringify(feedback)) as FeedbackAttributes;
  }
  async findByInterviewIdWithWhereClause(
    id: any,
    where: any,
  ): Promise<FeedbackAttributes> {
    const feedback = await Feedback.findOne({
      where: {
        interviewID: id,
        ...where,
      },
    });
    return feedback as any;
  }

  async createWithTransaction(
    data: any,
    transaction: any,
  ): Promise<FeedbackAttributes> {
    const newFeedback = await Feedback.create(data, {
      transaction: transaction,
    });
    return newFeedback as FeedbackAttributes;
  }

  async updateById(
    FeedbackID: any,
    data: any,
  ): Promise<FeedbackAttributes | undefined> {
    const feedback = await Feedback.findOne({
      where: {
        feedbackID: FeedbackID,
      },
    });

    Object.assign(feedback ?? {}, data);
    const updatedFeedback = await feedback?.save();
    return updatedFeedback as FeedbackAttributes;
  }
  async findByApplicationID(
    applicationID: string | number,
  ): Promise<FeedbackAttributes | undefined> {
    const feedbackDetails = await Feedback.findAll({
      where: {
        applicationID: applicationID,
      },
    });
    return feedbackDetails as any;
  }
  async findByApplicationIdWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ): Promise<FeedbackAttributes | undefined> {
    const feedbackDetails = await Feedback.findAll({
      where: {
        applicationID: applicationID,
      },
      transaction,
    });
    return JSON.parse(JSON.stringify(feedbackDetails)) as FeedbackAttributes;
  }
  async findAllValidFeedbacksByApplicationIdWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ): Promise<FeedbackAttributes | undefined> {
    const feedbackDetails = await Feedback.findAll({
      where: {
        applicationID: applicationID,
        isFeedbackValid: true,
      },
      transaction,
    });
    return JSON.parse(JSON.stringify(feedbackDetails)) as FeedbackAttributes;
  }
  async findPendingFeedbackByApplicationIdWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ): Promise<FeedbackAttributes | undefined> {
    const feedbackDetails = await Feedback.findOne({
      where: {
        applicationID,
        feedbackStatus: feedbackStatus.PENDING,
      },
      transaction,
    });
    return JSON.parse(JSON.stringify(feedbackDetails)) as FeedbackAttributes;
  }
  async updateIsFeedbackValidAndIsInterviewValid(
    interviewID: number,
    feedbackID: number,
    transaction: Transaction,
  ) {
    const updatedFeedback = JSON.parse(
      JSON.stringify(
        await Feedback.update(
          { isFeedbackValid: true },
          {
            where: {
              feedbackID,
            },
            returning: true, // This ensures that the updated rows are returned
          },
        ),
      ),
    );
    const updatedInterview = JSON.parse(
      JSON.stringify(
        await Interview.update(
          { isInterviewValid: true },
          {
            where: {
              interviewID,
            },
            returning: true, // This ensures that the updated rows are returned
          },
        ),
      ),
    );
    return {
      updatedInterview: updatedInterview[1][0],
      updatedFeedback: updatedFeedback[1][0],
    };
  }
  async updateFeedbackWhenApplicantAbsconds(
    feedbackID: number,
    overallRemarks: string,
  ) {
    const [updatedRowCount, updatedRows] = await Feedback.update(
      {
        feedbackStatus: feedbackStatus.REJECTED,
        overallRemarks,
        submittedBy: AUTOMATICALLY_SUBMITTED,
      },
      {
        where: {
          feedbackID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
  }
  async revertFeedbackFromApplicantAbsconded(
    feedbackID: number,
    updatedBy: string,
  ) {
    const [updatedRowCount, updatedRows] = await Feedback.update(
      {
        feedbackStatus: feedbackStatus.PENDING,
        overallRemarks: '',
        submittedBy: null,
        updatedBy,
      },
      {
        where: {
          feedbackID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return !updatedRows?.[0] ? false : updatedRows[0];
  }

  async getFeedbacksByApplicationID(applicationID: number) {
    const feedbacks = await Feedback.findAll({
      where: {
        applicationID,
      },
    });
    return JSON.parse(JSON.stringify(feedbacks));
  }
  async getFeedbacksByApplicationIDForReport(applicationID: number) {
    Application.hasMany(Feedback, { foreignKey: 'applicationID' });
    Feedback.belongsTo(Application, { foreignKey: 'applicationID' });
    const feedbacks = await Feedback.findAll({
      where: {
        applicationID,
        feedbackStatus: {
          [Op.in]: [feedbackStatus.APPROVED, feedbackStatus.REJECTED],
        },
      },
      include: {
        model: Application,
        attributes: ['name', 'applicationID'],
      },
    });
    return JSON.parse(JSON.stringify(feedbacks));
  }

  async getNumberOfFeedbacksByApplicationID(applicationID: number) {
    const numberOfFeedbacks = await Feedback.count({
      where: { applicationID },
    });
  }
}
