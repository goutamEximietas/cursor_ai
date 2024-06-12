
// import { DataTypes } from 'sequelize';
// import { sequelize } from "../connection.database";
export interface InterviewAttributes{
  interviewID?: number;
  requisitionID?: number;
  applicationID?: number;
  roundName?: string;
  roundNumber?: number;
  interviewStartTime?: string;
  interviewEndTime?: string;
  date?: Date;
  interviewLink?: string;
  interviewers?: string[];
  createdAt?: string;
  createdBy?: string;
  updatedBy?: string;
  feedbackStatus?: string;
  googleMeetEventId?: string;
  isVirtualInterview?: boolean;
}

// export const Interview =sequelize.define('Interview', {
//     interviewID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       primaryKey: true,
//       autoIncrement: true
//     },
//     requisitionID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//     },
//     applicationID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//     },
//     roundName: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//     roundNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: true,
//     },
//     interviewStartTime: {
//       type: DataTypes.TIME,
//       allowNull: false,
//     },
//     interviewEndTime: {
//       type: DataTypes.TIME,
//       allowNull: false,
//     },
//     date:{
//       type: DataTypes.DATE,
//       allowNull: false,
//     },
//     interviewLink: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//   interviewers: {
//     type: DataTypes.ARRAY(DataTypes.STRING),
//       allowNull: false,
//     },
//     createdBy: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     updatedBy: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//   },{
//     timestamps: true
//   });

// export default Interview;
