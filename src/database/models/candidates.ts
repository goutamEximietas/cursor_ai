'use strict';

import { Sequelize } from 'sequelize';
import { decrypt, encrypt, hash } from '../../utils/encryption.utils';

const { Model } = require('sequelize');
module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Candidates extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: any) {
      // define association here
    }
  }
  Candidates.init(
    {
      candidateID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.TEXT,
        allowNull: true,
        get(this: any) {
          const raw = this.getDataValue('email');
          if (!raw) return null;
          try {
            return decrypt<string>(raw);
          } catch {
            return null;
          }
        },
        set(this: any, value: string) {
          if (value) {
            this.setDataValue('email', encrypt(value));
            this.setDataValue('emailHash', hash(value));
          }
        },
      },

      emailHash: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      phone: {
        type: DataTypes.TEXT,
        allowNull: true,
        unique: false,
        get(this: any) {
          const raw = this.getDataValue('phone');
          if (!raw) return null;
          try {
            return decrypt<string>(raw);
          } catch {
            return null;
          }
        },
        set(this: any, value: string) {
          if (value) {
            this.setDataValue('phone', encrypt(value));
            this.setDataValue('phoneHash', hash(value));
          }
        },
      },
      phoneHash: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      preferredLocation: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      currentLocation: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      skills: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
      },
      currentCTC: {
        type: DataTypes.TEXT, // change from FLOAT to TEXT to store encrypted string
        allowNull: true,
        get(this: any) {
          const raw = this.getDataValue('currentCTC');
          if (!raw) return null;
          try {
            return decrypt<number>(raw);
          } catch {
            return null;
          }
        },
        set(this: any, value: number) {
          if (value != null) {
            this.setDataValue('currentCTC', encrypt(value));
          }
        },
      },

      expectedCTC: {
        type: DataTypes.TEXT,
        allowNull: true,
        get(this: any) {
          const raw = this.getDataValue('expectedCTC');
          if (!raw) return null;
          try {
            return decrypt<number>(raw);
          } catch {
            return null;
          }
        },
        set(this: any, value: number) {
          if (value != null) {
            this.setDataValue('expectedCTC', encrypt(value));
          }
        },
      },
      noticePeriod: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      experience: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      resumeFileKey: {
        type: DataTypes.JSONB,
        allowNull: true,
        get: function () {
          const thisReference: any = this;
          const value = thisReference.getDataValue('resumeFileKey') as any;
          return typeof value !== 'undefined'
            ? typeof value === 'string'
              ? JSON.parse(value)
              : value
            : { default: 'Undefined' };
        },
      },
      isCandidateValid: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      candidateStatus: {
        type: DataTypes.ENUM('PENDING', 'ACTIVE'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      requisitions: {
        type: DataTypes.ARRAY(DataTypes.INTEGER),
        allowNull: true,
      },
      currentApplicationStatus: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      source: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      recruiterRemark: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      conversationalRecruiterRemark: {
        type: DataTypes.JSONB,
        allowNull: false,
      },
      dateOfJoining: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      countryCode: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      relevantExperience: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      referredBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      owner: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      currentCompany: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      businessUnit: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      vertical: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      abscondReason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      isTechnicalHold: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      offerStatus: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      offerStatusMessage: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      joiningLocation: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      currentApplicationID: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      tags: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
        defaultValue: [],
      },
      degree: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      specialization: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Candidates',
      timestamps: true,
    },
  );
  return Candidates;
};
