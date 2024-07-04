'use strict';

import { Sequelize } from 'sequelize';

const { Model } = require('sequelize');
module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Location extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: any) {
      // define association here
    }
  }
  Location.init(
    {
      location: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
    },
    {
      sequelize,
      modelName: 'Location',
      timestamps: false,
    },
  );

  return Location;
};
