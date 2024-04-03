'use strict';
const { Model } = require('sequelize');
const User = require('./user');
const ApplicationModel = require("./application")
const Interview = require("./interview")
module.exports = (sequelize, DataTypes) => {
  class Feedback extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Feedback.init(
    {
      feedbackID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      interviewID: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      applicationID: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      roundName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      roundNumber: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      feedback: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
        get() {
          const rawValue = this.getDataValue('feedback');
          try {
            return JSON.parse(rawValue);
          } catch (error) {
            // Handle parsing error or return the raw value as needed
            return rawValue;
          }
        },
        set(value) {
          this.setDataValue('feedback', JSON.stringify(value));
        },
      },
      overallRemarks: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      feedbackStatus: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Feedback',
      timestamps: true,
    },
  );
  // Feedback.belongsTo(User, {
  //   foreignKey: 'createdBy',
  //   targetKey: 'email',
  //   onDelete: 'CASCADE',
  // });
  // User.hasMany(Feedback, { foreignKey: 'createdBy' });

  // Feedback.belongsTo(Interview, {
  //   foreignKey: 'interviewID',
  //   targetKey: 'interviewID',
  //   onDelete: 'CASCADE',
  // });
  // Interview.hasOne(Feedback, { foreignKey: 'interviewID' });

  // Feedback.belongsTo(ApplicationModel, {
  //   foreignKey: 'applicationID',
  //   targetKey: 'applicationID',
  //   onDelete: 'CASCADE',
  // });
  // ApplicationModel.hasMany(Feedback, { foreignKey: 'applicationID' });
  return Feedback;
};
