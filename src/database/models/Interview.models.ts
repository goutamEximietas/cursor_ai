// import { DataTypes } from 'sequelize';
// import { sequelize } from "../connection.database";
export interface InterviewAttributes {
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
  isInterviewValid?: boolean;
}
