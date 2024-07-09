'use strict';
import { Model, Sequelize, DataTypes } from 'sequelize';

export interface ITags {
  tag: string;
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Tags extends Model<ITags> {
    static associate(models: any) {
      // define association here
    }
  }

  Tags.init(
    {
      tag: { type: DataTypes.STRING, primaryKey: true },
    },
    {
      sequelize,
      timestamps: false,
      modelName: 'Tags',
    },
  );

  return Tags;
};
