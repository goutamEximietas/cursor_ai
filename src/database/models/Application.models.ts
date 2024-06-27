// import { DataTypes } from 'sequelize';
import {Op} from 'sequelize';
// import {sequelize} from '../connection.database';

export interface PhoneAttributes {
  countryCode: string;
  number: number;
}
interface resumeAttributes{
  key: string;
  type: string;
}
export interface interviewRoundInterface {
  name?: string;
  interviewers?: string[];
}

export interface FilterInterface {
  requisitionID?:number|string;
  noticePeriod?: {
    [Op.gte]: number|string; // Adjust the type according to your noticePeriod type
  };
  experience?: {
    [Op.gte]?: number|string; // Adjust the type according to your minExperience type
    [Op.lte]?: number|string; // Adjust the type according to your maxExperience type
  };
  applicationStatus?: string
}
export interface ApplicationAttributes {
  applicationID: number;
  requisitionID: number;
  interviewRounds: interviewRoundInterface[];
  additionalInterviewRounds?: interviewRoundInterface[];
  candidateID: number;
  name: string;
  email: string;
  phone: PhoneAttributes;
  currentCTC: Number;
  expectedCTC: Number;
  noticePeriod: Number;
  currentLocation?: string;
  permanentLocation?: string;
  skills?: string[];
  experience?: number;
  resumeFileKey: resumeAttributes;
  applicationStatus: string;
  source?:string;
  createdBy: string;
  updatedBy: string;
  recruiterRemark?:string;
}

// export const ApplicationModel = sequelize.define(
//   'Application',
//   {
//     applicationID: {
//       type: DataTypes.INTEGER,
//       primaryKey: true,
//       allowNull: false,
//       autoIncrement: true,
//     },
//     requisitionID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//     },
//     interviewRounds: {
//       type: DataTypes.ARRAY(DataTypes.JSON),
//       allowNull: true,
//     },
//     candidateID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//     },
//     name: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     email: {
//       type: DataTypes.STRING,
//       allowNull: false,
//       unique: true,
//     },
//     phone: {
//       type: DataTypes.JSONB,
//       allowNull: false,
//       unique: true,
//     },
//     currentLocation: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     permanentLocation: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     skills: {
//       type: DataTypes.ARRAY(DataTypes.STRING),
//       allowNull: false,
//     },
//     currentCTC: {
//       type: DataTypes.FLOAT,
//       allowNull: false,
//     },
//     expectedCTC: {
//       type: DataTypes.FLOAT,
//       allowNull: false,
//     },
//     noticePeriod: {
//       type: DataTypes.DECIMAL,
//       allowNull: false,
//     },
//     experience: {
//       type: DataTypes.FLOAT,
//       allowNull: false,
//     },
//     resumeFileKey: {
//       type: DataTypes.JSONB,
//       allowNull: false,
//       get: function () {
//         const value = this.getDataValue('resumeFileKey');
//         return typeof value !== 'undefined'
//           ? JSON.parse(value as string)
//           : { default: 'Undefined' };
//       },
//       set: function (value: any) {
//         this.setDataValue('resumeFileKey', JSON.stringify(value));
//       },
//     },
//     applicationStatus: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     createdBy: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     updatedBy: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//   },
//   {},
// );
