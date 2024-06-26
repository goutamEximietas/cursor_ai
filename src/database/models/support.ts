'use strict';
const { Model } = require('sequelize');

interface supportFileKeyAttributes {
  key: string;
  type: string;
}
export interface ISupportAttributes {
    supportID?:number;
    supportFileKey?: supportFileKeyAttributes;
    message?: string;
    createdBy?:string;
    updatedBy?:string;
    createdAt?:string;
    updatedAt?:string;
}

module.exports = (sequelize: any, DataTypes: any) => {
  class Support extends Model {
    static associate(models: any) {}
  }
  Support.init(
    {
      supportID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      supportFileKey: {
        type: DataTypes.ARRAY(DataTypes.JSON),
        allowNull: false,
      },
      message: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      isTicketClosed:{
        type:DataTypes.BOOLEAN,
        allowNull:false,
        defaultValue:false
      },
      createdBy: {
        type: DataTypes.STRING,
      },
      updatedBy: {
        type: DataTypes.STRING,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: 'Support',
      timestamps: true,
    },
  );

  return Support;
};
