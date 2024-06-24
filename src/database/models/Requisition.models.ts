// import { DataTypes } from 'sequelize';
// import {sequelize} from '../../database/connection.database';
import { approvalStatus, requisitionStatus } from '../../utils/constants.utils';
// interface IInterviewRound {
//   name?: string;
//   interviewers?: string[];
// }

interface IRejectionMessage {
  hr?:string;
  bu?:string;
  finance?:string;
}
interface IJobDescription{
  key: string;
  type: string;
}

export interface IRequisition {
  [x: string]: any;
  requisitionID?: string;
  jobDescriptionFileKey?: IJobDescription;
  hiringManager?: string;
  band?: string;
  grade?: string;
  title?: string;
  skills?: string[];
  businessUnit?: string;
  minExperience?:Number;
  maxExperience?:Number;
  panelists?: string[];
  interviewRounds?: string[];
  requisitionStory?: string;
  location?: string[];
  hrRecruiters?: string[];
  requisitionStatus?:'PENDING'
    | 'APPROVED'
    | 'ACTIVE'
    | 'CLOSED'
    | 'REJECTED'
    |'CANCELLED';
  hrApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  buApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  financeApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  isRequisitionDeleted?: boolean;
  rejectionMessage?:IRejectionMessage;
  numberOfApplications?:Number;
  designation?: string;
  terminationReason?: string;
  client?:string;
  project?:string;
  isScreeningRequired?:boolean;
  tags?:string;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: string;
  updatedBy?: string;
  
}


const approvalStatusEnumValues = Object.values(approvalStatus) as string[]
const requisitionStatusEnumValues = Object.values(requisitionStatus) as string[]



// export const Requisition = sequelize.define(
//   'Requisition',
//   {
//     requisitionID: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       primaryKey: true,
//       autoIncrement: true,f
//     },
//     jobDescriptionFileKey: {
//       type: DataTypes.JSON,
//       allowNull: false,
//       get: function () {
//         const value = this.getDataValue('jobDescriptionFileKey');
//         return typeof value !== 'undefined' ? JSON.parse(value as string) : { default: 'Undefined' }; 
//       },
//       set: function (value: any) {
//         this.setDataValue('jobDescriptionFileKey', JSON.stringify(value));
//       },
//     },
//     hiringManager: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//     band: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//     grade: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//     title: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//     skills: {
//       type: DataTypes.ARRAY(DataTypes.STRING),
//       allowNull: true,
//     },
//     businessUnit: {
//       type: DataTypes.STRING,
//       allowNull: true,
//     },
//     minExperience:{
//       type:DataTypes.INTEGER,
//       allowNull:false
//     },
//     maxExperience:{
//       type:DataTypes.INTEGER,
//       allowNull:false
//     },
//     panelists: {
//       type: DataTypes.ARRAY(DataTypes.STRING),
//       allowNull: false,
//     },
//     interviewRounds: {
//       type: DataTypes.ARRAY(DataTypes.STRING),
//       allowNull: true,
//     },
//     location: {
//       type: DataTypes.ARRAY(DataTypes.STRING),
//       allowNull: true,
//     },
//     hrRecruiters: {
//       type: DataTypes.ARRAY(DataTypes.STRING),
//       allowNull: true,
//     },
//     requisitionStatus: {
//       type: DataTypes.ENUM(...requisitionStatusEnumValues),
//       allowNull: false,
//       defaultValue:requisitionStatus.PENDING
//     },
//     hrApprovalStatus: {
//       type: DataTypes.ENUM(...approvalStatusEnumValues),
//       allowNull: false,
//       defaultValue: approvalStatus.PENDING
//     },
//     buApprovalStatus: {
//       type: DataTypes.ENUM(...approvalStatusEnumValues),
//       allowNull: false,
//       defaultValue: approvalStatus.PENDING

//     },
//     requisitionStory: {
//       type: DataTypes.TEXT,
//       allowNull: true,
//     },
//     financeApprovalStatus: {
//       type: DataTypes.ENUM(...approvalStatusEnumValues),
//       allowNull: false,
//       defaultValue: approvalStatus.PENDING

//     },
//     isRequisitionDeleted: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false
//     },
//     rejectionMessage: {
//       type: DataTypes.JSON,
//       allowNull:true,
//       defaultValue:null,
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
