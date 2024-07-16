'use strict';
import { Model, Sequelize, DataTypes } from 'sequelize';

export interface IClients {
  client?: string;
  projects?: string[];
  clientStatus?: 'ACTIVE' | 'INACTIVE';
}

module.exports = (sequelize: Sequelize, DataTypes: any) => {
  class Client extends Model<IClients> {
    static associate(models: any) {
      // define association here
    }
  }

  Client.init(
    {
      client: {
        type: DataTypes.STRING,
        primaryKey: true,
      },
      projects: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
      },
      clientStatus: {
        type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
        defaultValue: 'ACTIVE',
      },
    },
    {
      sequelize,
      modelName: 'Client',
      timestamps: false,
    },
  );

  return Client;
};
