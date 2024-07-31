// import { DataTypes } from 'sequelize';
// import {sequelize} from '../../database/connection.database';
import { approvalStatus, requisitionStatus } from '../../utils/constants.utils';
// interface IInterviewRound {
//   name?: string;
//   interviewers?: string[];
// }

interface IRejectionMessage {
  hr?: string;
  bu?: string;
  finance?: string;
}
interface IJobDescription {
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
  minExperience?: Number;
  maxExperience?: Number;
  panelists?: string[];
  interviewRounds?: string[];
  requisitionStory?: string;
  location?: string[];
  hrRecruiters?: string[];
  requisitionStatus?:
    | 'PENDING'
    | 'APPROVED'
    | 'ACTIVE'
    | 'CLOSED'
    | 'REJECTED'
    | 'CANCELLED';
  hrApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  buApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  financeApprovalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  isRequisitionDeleted?: boolean;
  rejectionMessage?: IRejectionMessage;
  numberOfApplications?: Number;
  designation?: string;
  terminationReason?: string;
  client?: string;
  project?: string;
  isScreeningRequired?: boolean;
  tags?: string;
  totalToJoin?: number;
  joinedApplications?: number[];
  priority?: number;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: string;
  updatedBy?: string;
}
