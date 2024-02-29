 import { UUID } from "crypto";
import { DataTypes } from 'sequelize';
import {sequelize} from '../../database/connection.database';
import { feedbackStatus } from "../../utils/constants.utils";
// import { User } from "./User.models";
// import { Interview } from "./Interview.models";

interface skillAttributes {
  skillName: string;
  score: number;
}
export interface FeedbackAttributes {
  feedbackID?: UUID;
  interviewID?: UUID;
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
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
      unique: true,
    },
    interviewID: {
      type: DataTypes.UUID,
      allowNull: false,
      // references: {
      //   model: Interview, 
      //   key : 'uuid'
      // },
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
    createdAt: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.STRING,
      allowNull: true,
      // references: {
      //   model: User, 
      //   key: 'email',
      // },
    },
  },
  {
    timestamps: true
  });


// export default Feedback;
