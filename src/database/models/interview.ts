'use strict';

import { Sequelize } from 'sequelize';

const { Model } = require('sequelize');
module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Interview extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: any) {
      // define association here
    }
  }
  Interview.init(
    {
      interviewID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      requisitionID: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      applicationID: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      roundName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      roundNumber: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      interviewStartTime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      interviewEndTime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      date: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      interviewLink: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      interviewers: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      googleMeetEventId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isVirtualInterview: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      isInterviewValid: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: 'Interview',
      timestamps: true,
    },
  );
  //   Interview.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email', onDelete: 'CASCADE' });
  // User.hasMany(Interview, { foreignKey: 'createdBy' });

  // Interview.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email', onDelete: 'CASCADE' });
  // User.hasMany(Interview, { foreignKey: 'updatedBy' });

  // Interview.belongsTo(Requisition, { foreignKey: 'requisitionID', targetKey: 'requisitionID', onDelete: 'CASCADE' });
  // Requisition.hasMany(Interview, { foreignKey: 'requisitionID' });

  // Interview.belongsTo(ApplicationModel, { foreignKey: 'applicationID', targetKey: 'applicationID', onDelete: 'CASCADE' });
  // ApplicationModel.hasMany(Interview, { foreignKey: 'applicationID' });
  return Interview;
};
