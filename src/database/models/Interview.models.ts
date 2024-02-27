
import { UUID } from "crypto";
import { DataTypes } from 'sequelize';
import { sequelize } from "../connection.database";
import {User} from '../models/User.models';
// import { ApplicationModel } from "./Application.models";
import { Requisition } from "./Requisition.models";
export interface InterviewAttributes{
  interviewID?: UUID;
  requisitionID?: UUID;
  applicationID?: UUID;
  roundName?: string;
  roundNumber?: number;
  interviewTime?: number;
  interviewLink?: string;
  interviewer?: string;
  createdAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export const Interview =sequelize.define('Interview', {
    interviewID: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
      unique: true,
    },
    requisitionID: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: Requisition, 
        key : 'uuid'
      },
    },
    applicationID: {
      type: DataTypes.UUID,
      allowNull: false,
      // references: {
      //   model: ApplicationModel, 
      //   key: 'uuid',
      // },
    },
    roundName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    roundNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    interviewTime: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    interviewLink: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    interviewer: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    createdBy: {
      type: DataTypes.STRING,
      allowNull: false,
      references: {
        model: User, 
        key: 'email',
      },
    },
    updatedBy: {
      type: DataTypes.STRING,
      allowNull: true,
      // references: {
      //   model: User, 
      //   key: 'email',
      // },
    },
  },{
    timestamps: true
  });

// export default Interview;
