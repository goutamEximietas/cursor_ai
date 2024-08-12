'use strict';
import { Model, Sequelize, DataTypes } from 'sequelize';

export interface ITitles {
  title: string;
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Titles extends Model<ITitles> {
    static associate(models: any) {
      // define association here
    }
  }

  Titles.init(
    {
      title: { type: DataTypes.STRING, primaryKey: true },
    },
    {
      sequelize,
      timestamps: false,
      modelName: 'Titles',
    },
  );

  return Titles;
};
