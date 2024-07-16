'use strict';

import { Sequelize } from 'sequelize';

const { Model } = require('sequelize');
module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class JobDetails extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: any) {
      // define association here
    }
  }
  JobDetails.init(
    {
      designation: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      band: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      grade: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'JobDetails',
      timestamps: false,
    },
  );

  // Define the primary key separately
  JobDetails.removeAttribute('id'); // Remove default id attribute
  // JobDetails.addPrimaryKey(['title']); // Add primary key for the 'title' attribute

  return JobDetails;
};
