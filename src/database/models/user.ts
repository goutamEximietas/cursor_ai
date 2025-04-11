'use strict';
import { Model, Sequelize, DataTypes } from 'sequelize';
import { fetchPanelistEmails } from '../../utils/functions.utils';
interface UserAttributes {
  email: string;
  name: string;
  role?: string | null;
  isUserValid: boolean;
  token?: string | null;
  googleAccessToken?: string | null;
  googleRefreshToken?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy: string;
  updatedBy: string;
  isEmailNotificationRequired: boolean;
  manager?: string | null;
  reportees?: string[];
  permissions?: string[];
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class User extends Model<UserAttributes> {
    static associate(models: any) {
      // define association here
    }
  }

  User.init(
    {
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      role: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isUserValid: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
      },
      token: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      googleAccessToken: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      googleRefreshToken: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      createdBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      updatedBy: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isEmailNotificationRequired: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      manager: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      reportees: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
        defaultValue: [],
      },
      permissions: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
        defaultValue: [],
      },
    },
    {
      sequelize,
      modelName: 'User',
      timestamps: false,
    },
  );

  // Define the primary key separately

  User.afterCreate(async (user: User, options: any) => {
    fetchPanelistEmails();
  });

  return User;
};
