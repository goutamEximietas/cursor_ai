'use strict';

import { Sequelize, Model, DataTypes } from 'sequelize';
// import User from './user';
// import ApplicationModel from './application';
// import Interview from './interview';

interface FeedbackAttributes {
  feedbackID: number;
  interviewID: number;
  applicationID: number;
  roundName: string;
  roundNumber: number | null;
  feedback: Record<string, any>;
  overallRemarks: string;
  feedbackStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdBy: string | null;
  updatedBy: string | null;
  isFeedbackValid: boolean;
  submittedBy: string | null;
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Feedback extends Model<FeedbackAttributes> {
    static associate(models: any) {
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
            return JSON.parse(rawValue as unknown as string);
          } catch (error) {
            // Handle parsing error or return the raw value as needed
            return rawValue;
          }
        },
        set(value) {
          this.setDataValue('feedback', JSON.stringify(value) as any);
        },
      },
      overallRemarks: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      feedbackStatus: {
        type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      isFeedbackValid: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      submittedBy: {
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
