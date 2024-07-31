'use strict';
import { Model, Sequelize, DataTypes } from 'sequelize';
// import BusinessUnit from './businessunitModel';
// import User from './user';

interface RequisitionAttributes {
  requisitionID: number;
  jobDescriptionFileKey: any;
  hiringManager: string | null;
  band: string | null;
  grade: string | null;
  title: string | null;
  skills: string[] | null;
  businessUnit: string | null;
  minExperience: number;
  maxExperience: number;
  panelists: string[];
  interviewRounds: string[] | null;
  location: string[] | null;
  hrRecruiters: string[] | null;
  requisitionStatus: 'PENDING' | 'APPROVED' | 'ACTIVE' | 'CLOSED' | 'REJECTED';
  hrApprovalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  buApprovalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  requisitionStory: string | null;
  financeApprovalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  isRequisitionDeleted: boolean;
  rejectionMessage: any | null;
  createdBy: string;
  updatedBy: string;
  designation: string;
  terminationReason: string;
  client: string;
  project: string;
  isScreeningRequired: boolean;
  tags: string;
  totalToJoin: number;
  joinedApplications: number[];
  priority: number;
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Requisition extends Model<RequisitionAttributes> {
    static associate(models: any) {
      // Define associations here
      // See https://sequelize.org/v5/manual/associations.html
    }
  }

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
            ? JSON.parse(value as string)
            : { default: 'Undefined' };
        },
        set(value: any) {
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
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      maxExperience: {
        type: DataTypes.FLOAT,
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
          'CANCELLED',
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
      designation: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      terminationReason: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
      },
      client: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      project: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isScreeningRequired: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      tags: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
      },
      totalToJoin: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      joinedApplications: {
        type: DataTypes.ARRAY(DataTypes.INTEGER),
        allowNull: true,
        defaultValue: [],
      },
      priority: {
        type: DataTypes.INTEGER,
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
