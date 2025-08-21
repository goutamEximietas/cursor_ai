'use strict';

import { Sequelize } from 'sequelize';
import { decrypt, encrypt, hash } from '../../utils/encryption.utils';

const { Model } = require('sequelize');
const User = require('./user');
const Requisition = require('./requisition');
const Candidates = require('./candidates');
module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Application extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: any) {
      // define association here
    }
  }
  Application.init(
    {
      applicationID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
      },
      requisitionID: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      interviewRounds: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
      },
      additionalInterviewRounds: {
        type: DataTypes.ARRAY(DataTypes.STRING),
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
        unique: false,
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
        unique: false,
      },
      currentLocation: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      preferredLocation: {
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
        type: DataTypes.DECIMAL,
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
      applicationStatus: {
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
      screenRejectReason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      buRejectReason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      offerDetails: {
        type: DataTypes.JSONB,
        allowNull: true,
        get(this: any) {
          const raw = this.getDataValue('offerDetails');
          if (!raw) return null;

          const decrypted = { ...raw };

          // Decrypt sensitive fields
          ['ctc', 'fixedCTC', 'variableCTC', 'joiningBonus'].forEach((key) => {
            if (raw?.[key]) {
              try {
                decrypted[key] = decrypt(raw[key]);
              } catch {
                decrypted[key] = null; // Fallback if decryption fails
              }
            }
          });

          return decrypted;
        },
        set(this: any, value: any) {
          const encrypted = { ...value };

          // Encrypt sensitive fields
          ['ctc', 'fixedCTC', 'variableCTC', 'joiningBonus'].forEach((key) => {
            if (key && value?.[key] != null) {
              encrypted[key] = encrypt(value[key]);
            }
          });

          this.setDataValue('offerDetails', encrypted);
        },
      },

      isInternalSourcing: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      screenedBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      relevantExperience: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      countryCode: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      referredBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      owner: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      movedFrom: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      movedTo: {
        type: DataTypes.INTEGER,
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
      screenSelectReason: {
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
      previousStatus: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      otp: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isQuestionnaireEmailSent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      tags: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
        defaultValue: [],
      },
      taRejectReason: {
        type: DataTypes.TEXT,
        allowNull: true,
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
      modelName: 'Application',
    },
  );

  return Application;
};
