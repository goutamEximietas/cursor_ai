'use strict';
import { Model, Sequelize, DataTypes } from 'sequelize';

export interface ScreeningQuestionnaireAttributes {
  id?: number;
  dataObject: object;
  applicationID: number;
  createdAt?: Date;
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class ScreeningQuestionnaire extends Model<ScreeningQuestionnaireAttributes> {
    static associate(models: any) {
      // Define associations here if needed
    }
  }

  ScreeningQuestionnaire.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      dataObject: {
        type: DataTypes.JSONB,
        allowNull: false,
      },
      applicationID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
      },
    },
    {
      sequelize,
      timestamps: true,
      updatedAt: false,
      modelName: 'ScreeningQuestionnaire',
      tableName: 'ScreeningQuestionnaire',
    },
  );

  return ScreeningQuestionnaire;
};
