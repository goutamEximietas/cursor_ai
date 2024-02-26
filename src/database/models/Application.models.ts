import { DataTypes } from 'sequelize';
import {sequelize} from '../../database/connection.database';
import { applicationStatus } from './../../utils/constants.utils';

export interface PhoneAttributes {
  countryCode: string;
  number: number;
}
export interface interviewRoundInterface {
  name?: string;
  interviewers?: string[];
}
export interface ApplicationAttributes {
  uniqueApplicationID: string;
  applicationID: string;
  requisitionID: string;
  interviewRounds: interviewRoundInterface;
  candidateID: string;
  name: string;
  email: string;
  phone: PhoneAttributes;
  currentCTC: Number;
  expectedCTC: Number;
  noticePeriod: Number;
  resumeFileKey: string;
  applicationStatus: 'PENDING' | 'ACTIVE' | 'ACCEPTED' | 'REJECTED';
  createdBy: string;
}

const applicationStatusEnumValues = Object.values(applicationStatus) as string[]

export const ApplicationModel = sequelize.define(
  'Application',
  {
    uniqueApplicationID: {
      type: DataTypes.UUIDV4,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
    },
    applicationID: {
      type: DataTypes.UUID,
      unique: true,
      allowNull: false,
    },
    requisitionID: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    interviewRounds: {
      type: DataTypes.ARRAY(DataTypes.JSON),
      allowNull: true,
    },
    candidateID: {
        type: DataTypes.UUIDV4,
        allowNull: false,
        unique: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    phone: {
        type: DataTypes.JSONB,
        allowNull: false,
        primaryKey: true,
        unique: true,
    },
    currentCTC: {
      type: DataTypes.NUMBER,
      allowNull: false,
    },
    expectedCTC: {
      type: DataTypes.NUMBER,
      allowNull: false
    },
    noticePeriod: {
      type: DataTypes.NUMBER,
      allowNull: false
    },
    resumeFileKey: {
      type: DataTypes.STRING,
      allowNull: false
    },
    applicationStatus: {
      type: DataTypes.ENUM(...applicationStatusEnumValues),
      allowNull: false,
    },
    createdBy: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {},
);
