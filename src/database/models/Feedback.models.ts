
import { DataTypes } from 'sequelize';
import {sequelize} from '../../database/connection.database';
import { feedbackStatus } from "../../utils/constants.utils";

interface skillAttributes {
  skillName: string;
  score: number;
}
export interface FeedbackAttributes {
  feedbackID?: number;
  interviewID?: number;
  applicationID?: number;
  roundName?: string;
  questionAsked?: string;
  answers?: string;
  overallRemarks?: string;
  skillScores?: skillAttributes;
  feedbackStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
  createdBy?: string;
}

const feedbackStatusEnumValues = Object.values(feedbackStatus) as string[]

export const Feedback = sequelize.define('Feedback', {
    feedbackID: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      autoIncrement: true
    },
    interviewID: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    applicationID: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    roundName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    questionAsked: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    answers: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    overallRemarks: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    skillScores: {
      type: DataTypes.JSONB,
      allowNull: false,
      get: function () {
        return JSON.parse(this.getDataValue('skillScores') as string);
      },
      set: function (value: any) {
        this.setDataValue('skillScores', JSON.stringify(value));
      },
    },
    feedbackStatus: {
      type: DataTypes.ENUM(...feedbackStatusEnumValues),
      allowNull: false,
      defaultValue:feedbackStatus.PENDING
    },
    createdBy: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    timestamps: true
  });


// export default Feedback;
