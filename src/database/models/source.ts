'use strict';
import { Model, Sequelize } from 'sequelize';

export interface ISource {
  source: string;
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Sources extends Model<ISource> {
    static associate(models: any) {
      // define association here
    }
  }

  Sources.init(
    {
      source: { type: DataTypes.STRING, primaryKey: true },
    },
    {
      sequelize,
      timestamps: false,
      modelName: 'Sources',
    },
  );

  return Sources;
};
