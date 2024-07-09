'use strict';
import { Model, Sequelize, DataTypes } from 'sequelize';

export interface SkillsAttributes {
  skill: string;
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Skills extends Model<SkillsAttributes> {
    static associate(models: any) {
      // define association here
    }
  }

  Skills.init(
    {
      skill: { type: DataTypes.STRING, primaryKey: true },
    },
    {
      sequelize,
      timestamps: false,
      modelName: 'Skills',
    },
  );

  return Skills;
};
