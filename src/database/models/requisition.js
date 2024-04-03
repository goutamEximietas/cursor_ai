'use strict';
const { Model } = require('sequelize');
const BusinessUnit = require('./businessunitModel');
const User = require('./user');
// const {
//   approvalStatus,
//   requisitionStatus,
// } = require("../../utils/constants.utils");

module.exports = (sequelize, DataTypes) => {
  class Requisition extends Model {
    static associate(models) {
      // Define associations here
      // See https://sequelize.org/v5/manual/associations.html
    }
  }

  // const approvalStatusEnumValues = Object.values(approvalStatus) as string[];
  // const requisitionStatusEnumValues = Object.values(requisitionStatus) as string[];
  // const approvalStatusEnumValues = Object.values(approvalStatus);
  // const requisitionStatusEnumValues = Object.values(requisitionStatus);

  Requisition.init(
    {
      requisitionID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      jobDescriptionFileKey: {
        type: DataTypes.JSON,
        allowNull: false,
        get() {
          const value = this.getDataValue('jobDescriptionFileKey');
          return typeof value !== 'undefined'
            ? JSON.parse(value)
            : { default: 'Undefined' };
        },
        set(value) {
          this.setDataValue('jobDescriptionFileKey', JSON.stringify(value));
        },
      },
      hiringManager: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      band: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      grade: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      skills: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
      },
      businessUnit: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      minExperience: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      maxExperience: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      panelists: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
      },
      interviewRounds: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
      },
      location: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
      },
      hrRecruiters: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
      },
      requisitionStatus: {
        type: DataTypes.ENUM(
          'PENDING',
          'APPROVED',
          'ACTIVE',
          'CLOSED',
          'REJECTED',
        ),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      hrApprovalStatus: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      buApprovalStatus: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      requisitionStory: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      financeApprovalStatus: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      isRequisitionDeleted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      rejectionMessage: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: null,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'Requisition',
      timestamps: true,
    },
  );
  // Requisition.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email', onDelete: 'CASCADE' });
  // User.hasMany(Requisition, { foreignKey: 'createdBy' });

  // Requisition.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email', onDelete: 'CASCADE' });
  // User.hasMany(Requisition, { foreignKey: 'updatedBy' });

  // Requisition.belongsTo(BusinessUnit, { foreignKey: 'businessUnit', targetKey: 'businessUnit' });
  // BusinessUnit.hasMany(Requisition, { foreignKey: 'businessUnit' });

  return Requisition;
};
