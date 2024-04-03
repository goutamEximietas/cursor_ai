
// import { DataTypes } from 'sequelize';
// import {sequelize} from '../../database/connection.database';
// import { feedbackStatus } from "../../utils/constants.utils";

interface skillAttributes {
  skillName: string;
  score: number;
}
export interface FeedbackAttributes {
  feedbackID?: number;
  interviewID?: number;
  applicationID?: number;
  roundName?: string;
  roundNumber?: number;
  feedback?: {
    questionAsked?: string;
    answers?: string;
    skillScores: skillAttributes;
  };
  overallRemarks?: string;
  feedbackStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
  createdBy?: string;
  updatedBy?: string | null
}


// const feedbackStatusEnumValues = Object.values(feedbackStatus) as string[]

// export const Feedback = sequelize.define('Feedback', {
//     feedbackID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       primaryKey: true,
//       autoIncrement: true
//     },
//     interviewID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//     },
//     applicationID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//     },
//     roundName: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     roundNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: true,
//     },
//     feedback: {
//       type: DataTypes.JSONB,
//       allowNull: false,
//       defaultValue: {},
//       get: function () {
//         const rawValue = this.getDataValue('feedback');
//         try {
//           return JSON.parse(rawValue);
//         } catch (error) {
//           // Handle parsing error or return the raw value as needed
//           return rawValue;
//         }
//       },
//       set: function (value: any) {
//         this.setDataValue('feedback', JSON.stringify(value));
//       },
//     },
//     overallRemarks: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     feedbackStatus: {
//       type: DataTypes.ENUM(...feedbackStatusEnumValues),
//       allowNull: false,
//       defaultValue:feedbackStatus.PENDING
//     },
//     createdBy: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//   updatedBy: {
//     type: DataTypes.STRING,
//     allowNull: true,
//   },
//   },
//   {
//     timestamps: true
//   });



