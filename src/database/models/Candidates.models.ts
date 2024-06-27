// import { DataTypes } from 'sequelize';
// import {sequelize} from '../connection.database';
// // import {User} from '../models/User.models'

interface PhoneAttributes {
    countryCode: string;
    number: string;
  }
interface resumeAttributes{
  key: string;
  type: string;
}
export interface ICandidates {
  candidateID?: number;
  name?: string;
  email?: string;
  phone?: PhoneAttributes;
  permanentLocation?: string;
  currentLocation?: string;
  skills?: string[];
  currentCTC?: number;
  expectedCTC?: number;
  noticePeriod?: number;
  experience?: number;
  resumeFileKey?: resumeAttributes;
  isCandidateValid?: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  requisitions?:number[];
  candidateStatus?:string;
  currentApplicationStatus?:string;
  source?:string;
  recruiterRemark?:string;
}

// export const Candidates = sequelize.define(
//   'Candidates',
//   {
//     candidateID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       primaryKey: true,
//       autoIncrement: true,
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
//       get: function () {
//         return JSON.parse(this.getDataValue('phone') as string);
//       },
//       set: function (value: any) {
//         this.setDataValue('phone', JSON.stringify(value));
//       },
//     },
//     permanentLocation: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//     currentLocation: {
//       type: DataTypes.STRING,
//       allowNull: true,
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
//       type: DataTypes.INTEGER,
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
//         return JSON.parse(this.getDataValue('resumeFileKey') as string);
//       },
//       set: function (value: any) {
//         this.setDataValue('resumeFileKey', JSON.stringify(value));
//       },
//     },
//     isCandidateValid: {
//       type: DataTypes.BOOLEAN,
//       defaultValue: true,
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
//   {
//     timestamps: true,
//   },
// );

