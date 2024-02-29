import { DataTypes } from 'sequelize';
import {sequelize} from '../../database/connection.database';
import { approvalStatus, requisitionStatus } from '../../utils/constants.utils';
interface IInterviewRound {
  name?: string;
  interviewers?: string[];
}

export interface IRequisition {
  requisitionID?: string;
  jobDescription?: string;
  band?: string;
  grade?: string;
  title?: string;
  skills?: string[];
  businessUnit?: string;
  panelists?: string[];
  interviewRounds?: IInterviewRound[];
  location?: string;
  hrRecruiter?: string;
  requisitionStatus?:'PENDING'
    | 'APPROVED'
    | 'HR_RECRUITER_ASSIGNED'
    | 'CLOSED'
    | 'REJECTED';
  hrApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  buApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  financeApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  isRequisitionDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date
  createdBy?: string;
  updatedBy?: string;
  
}


const approvalStatusEnumValues = Object.values(approvalStatus) as string[]
const requisitionStatusEnumValues = Object.values(requisitionStatus) as string[]



export const Requisition = sequelize.define(
  'Requisition',
  {
    requisitionID: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    jobDescription: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    band: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    grade: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    skills: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: true,
    },
    businessUnit: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    panelists: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: true,
    },
    interviewRounds: {
      type: DataTypes.ARRAY(DataTypes.JSON),
      allowNull: true,
    },
    location: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    hrRecruiter: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    requisitionStatus: {
      type: DataTypes.ENUM(...requisitionStatusEnumValues),
      allowNull: false,
      defaultValue:requisitionStatus.PENDING
    },
    hrApprovalStatus: {
      type: DataTypes.ENUM(...approvalStatusEnumValues),
      allowNull: false,
      defaultValue: approvalStatus.PENDING
    },
    buApprovalStatus: {
      type: DataTypes.ENUM(...approvalStatusEnumValues),
      allowNull: false,
      defaultValue: approvalStatus.PENDING

    },
    financeApprovalStatus: {
      type: DataTypes.ENUM(...approvalStatusEnumValues),
      allowNull: false,
      defaultValue: approvalStatus.PENDING

    },
    isRequisitionDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    createdBy: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    updatedBy: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    timestamps: true,
  },
);
