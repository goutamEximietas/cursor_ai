'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Candidates extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Candidates.init(
    {
      candidateID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      phone: {
        type: DataTypes.JSONB,
        allowNull: false,
        unique: true,
        get() {
          return JSON.parse(this.getDataValue('phone'));
        },
        set(value) {
          this.setDataValue('phone', JSON.stringify(value));
        },
      },
      permanentLocation: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      currentLocation: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      skills: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
      },
      currentCTC: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      expectedCTC: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      noticePeriod: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      experience: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      resumeFileKey: {
        type: DataTypes.JSONB,
        allowNull: false,
        get() {
          return JSON.parse(this.getDataValue('resumeFileKey'));
        },
        set(value) {
          this.setDataValue('resumeFileKey', JSON.stringify(value));
        },
      },
      isCandidateValid: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'Candidates',
      timestamps: true,
    },
  );
  // Candidates.belongsTo(User, {
  //   foreignKey: 'createdBy',
  //   targetKey: 'email',
  //   onDelete: 'CASCADE',
  // });
  // User.hasMany(Candidates, { foreignKey: 'createdBy' });

  // Candidates.belongsTo(User, {
  //   foreignKey: 'updatedBy',
  //   targetKey: 'email',
  //   onDelete: 'CASCADE',
  // });
  // User.hasMany(Candidates, { foreignKey: 'updatedBy' });
  return Candidates;
};
