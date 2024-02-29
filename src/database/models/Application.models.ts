import { DataTypes } from 'sequelize';
import {sequelize} from '../../database/connection.database';
import { applicationStatus } from './../../utils/constants.utils';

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
export interface ApplicationAttributes {
  applicationID: number;
  requisitionID: number;
  interviewRounds: interviewRoundInterface;
  candidateID: number;
  name: string;
  email: string;
  phone: PhoneAttributes;
  currentCTC: Number;
  expectedCTC: Number;
  noticePeriod: Number;
  resumeFileKey: resumeAttributes;
  applicationStatus: 'PENDING' | 'ACTIVE' | 'ACCEPTED' | 'REJECTED';
  createdBy: string;
}

const applicationStatusEnumValues = Object.values(applicationStatus) as string[]

export const ApplicationModel = sequelize.define(
  'Application',
  {
    applicationID: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement:true
    },
    requisitionID: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    interviewRounds: {
      type: DataTypes.ARRAY(DataTypes.JSON),
      allowNull: true,
    },
    candidateID: {
        type: DataTypes.INTEGER,
        allowNull: false,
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
        // primaryKey: true,
        unique: true,
    },
    currentCTC: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    expectedCTC: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    noticePeriod: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    resumeFileKey: {
      type: DataTypes.JSONB,
      allowNull: false,
      get: function () {
        return JSON.parse(this.getDataValue('resumeFileKey') as string);
      },
      set: function (value: any) {
        this.setDataValue('resumeFileKey', JSON.stringify(value));
      },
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
