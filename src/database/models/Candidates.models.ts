import { UUID } from 'crypto';
import { DataTypes,Sequelize } from 'sequelize';
// import {sequelize} from '../connection.database';

interface PhoneAttributes {
    countryCode: string;
    number: number;
  }
export interface Candidates{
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


export const Candidates = (sequelize: Sequelize) => {
  return sequelize.define('Candidate', {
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
      type: DataTypes.JSONB, // Use JSONB for better JSON support in PostgreSQL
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
      type: DataTypes.INTEGER, // Use INTEGER instead of NUMBER for whole numbers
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
      defaultValue: 'zombie'
    //   references: {
    //     model: 'User', // Assuming your user model is named 'User'
    //     key: 'email',
    //   },
    },
  });
};

export default Candidates;
