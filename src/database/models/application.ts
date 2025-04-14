'use strict';

import { Sequelize } from 'sequelize';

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
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      phone: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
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
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      expectedCTC: {
        type: DataTypes.FLOAT,
        allowNull: true,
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
