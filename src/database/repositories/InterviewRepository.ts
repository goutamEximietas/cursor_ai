import Repository from '../repository';
import { InterviewAttributes } from '../models/Interview.models';
import { FeedbackAttributes } from '../models/Feedback.models';
import { feedbackStatus, roles } from '../../utils/constants.utils';
import { Op, Transaction } from 'sequelize';
import { UserAttributes } from '../models/User.models';
// const Interview = require("../models/interview");
// const Feedback = require("../models/feedback")
const {
  Application,
  Interview,
  Feedback,
  User,
  ScreeningQuestionnaire,
} = require('../modelDefinitions');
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
        isInterviewValid: true,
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

  async deleteById(
    interviewID: any,
    email: string,
    transaction: any,
  ): Promise<any> {
    const [updatedRowCount, updatedRows] = await Interview.update(
      { isInterviewValid: false, updatedBy: email },
      {
        where: {
          interviewID,
        },
        transaction,

        returning: true, // This ensures that the updated rows are returned
      },
    );
    await Feedback.update(
      { isFeedbackValid: false, updatedBy: email },
      {
        where: {
          interviewID,
        },
        transaction,

        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
  }

  async deleteByIdWithoutTransaction(
    interviewID: any,
    email: string,
  ): Promise<any> {
    const [updatedRowCount, updatedRows] = await Interview.update(
      { isInterviewValid: false, updatedBy: email },
      {
        where: {
          interviewID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    await Feedback.update(
      { isFeedbackValid: false, updatedBy: email },
      {
        where: {
          interviewID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    return updatedRows;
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
  async readFeedbackByInterviewIdForReport(
    interviewID: number,
  ): Promise<FeedbackAttributes | undefined> {
    Application.hasMany(Feedback, { foreignKey: 'applicationID' });
    Feedback.belongsTo(Application, { foreignKey: 'applicationID' });
    const response = await Feedback.findOne({
      where: {
        interviewID: interviewID,
      },
      include: {
        model: Application,
        attributes: ['name', 'applicationID'],
      },
    });
    if (response) {
      return JSON.parse(JSON.stringify(response)) as any;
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
  async getAllInterviewForApplicationID(
    applicationID: number,
  ): Promise<InterviewAttributes[] | undefined> {
    return JSON.parse(
      JSON.stringify(
        await Interview.findAll({
          where: {
            applicationID,
          },
        }),
      ),
    );
  }
  async getAllInterviewForApplicationIDWithTransaction(
    applicationID: number,
    transaction: Transaction,
  ): Promise<InterviewAttributes[] | undefined> {
    return JSON.parse(
      JSON.stringify(
        await Interview.findAll({
          where: {
            applicationID,
          },
          transaction,
        }),
      ),
    );
  }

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
  async getAllInterviewDetailsByPanelistEmail(
    role: string,
    panelistEmail: string,
    whereForInterview: Record<string, any>,
    whereForApplication: Record<string, any>,
    whereForFeedbacks: Record<string, any>,
    limit: number,
    offset: number,
  ) {
    Feedback.belongsTo(Interview, { foreignKey: 'interviewID' });
    Interview.belongsTo(Application, { foreignKey: 'applicationID' });
    Application.hasMany(Interview, { foreignKey: 'applicationID' });
    Interview.hasOne(Feedback, { foreignKey: 'interviewID' });
    ScreeningQuestionnaire.belongsTo(Application, {
      foreignKey: 'applicationID',
    });
    Application.hasOne(ScreeningQuestionnaire, { foreignKey: 'applicationID' });

    let whereClauseForInterview: Record<string, any> = {};
    if (role === roles.ADMIN) {
      whereClauseForInterview = {
        ...whereForInterview,
      };
    } else {
      whereClauseForInterview = {
        interviewers: { [Op.contains]: [panelistEmail] },
        ...whereForInterview,
      };
    }

    const interviews = await Interview.findAll({
      where: whereClauseForInterview,
      order: [['createdAt', 'DESC']],
      limit: limit,
      offset: offset,
      include: [
        {
          model: Application,
          where: { ...whereForApplication },
          attributes: [
            'name',
            'resumeFileKey',
            'candidateID',
            // 'applicationStatus',
            'isTechnicalHold',
            'offerStatus',
          ],
          required: true,
          include: [
            {
              model: ScreeningQuestionnaire,
              attributes: ['dataObject', 'applicationID', 'createdAt'],
              required: false,
            },
          ],
        },
        {
          model: Feedback,
          where: { ...whereForFeedbacks },
          attributes: [
            'feedbackStatus',
            'updatedBy',
            'createdAt',
            'updatedAt',
            'submittedBy',
          ],
          required: true,
        },
      ],
    });
    const numberOfInterviews = await Interview.count({
      where: whereClauseForInterview,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Application,
          where: { ...whereForApplication },
          attributes: [
            'name',
            'resumeFileKey',
            'candidateID',
            // 'applicationStatus',
            'offerStatus',
          ],
          required: true,
        },
        {
          model: Feedback,
          where: { ...whereForFeedbacks },
          attributes: [
            'feedbackStatus',
            'updatedBy',
            'createdAt',
            'updatedAt',
            'submittedBy',
          ],
          required: true,
        },
      ],
    });

    const result = interviews.map((interview: any) => {
      const interviewData = interview.toJSON();
      return {
        ...interviewData,
        name: interviewData?.Application?.name ?? '',
        resumeFileKey: interviewData?.Application?.resumeFileKey ?? '',
        candidateID: interviewData?.Application?.candidateID ?? '',
        applicationStatus: interviewData?.Application?.applicationStatus ?? '',
        offerStatus: interviewData?.Application?.offerStatus ?? null,
        feedbackStatus: interviewData?.Feedback?.feedbackStatus ?? '',
        feedbackUpdatedBy: interviewData?.Feedback?.updatedBy ?? '',
        feedbackSubmittedBy: interviewData?.Feedback?.submittedBy ?? '',
        feedbackCreatedAt: interviewData?.Feedback?.createdAt ?? '',
        feedbackUpdatedAt: interviewData?.Feedback?.updatedAt ?? '',
      };
    });

    return { data: result, numberOfInterviews };
  }
}
