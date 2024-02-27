import { UUID } from 'crypto';
import { DataTypes } from 'sequelize';
import {sequelize} from '../connection.database';
import {User} from '../models/User.models'

interface PhoneAttributes {
    countryCode: string;
    number: string;
  }
export interface ICandidates{
    candidateID?: UUID;
    name?: string;
    email?: string;
    phone?: PhoneAttributes;
    currentCTC?: number;
    expectedCTC?: number;
    noticePeriod?: number;
    resumeFileKey?: string;
    isCandidateValid?: boolean;
    createdAt?: string
    updatedAt?: string;
    createdBy?: string;
}


export const Candidates = sequelize.define('Candidates', {
    candidateID: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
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
      unique: true,
      get: function () {
        return JSON.parse(this.getDataValue('phone') as string);
      },
      set: function (value: any) {
        this.setDataValue('phone', JSON.stringify(value));
      },
    },
    currentCTC: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    expectedCTC: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    noticePeriod: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    resumeFileKey: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    isCandidateValid: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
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
  },
  {
    timestamps: true
  });

