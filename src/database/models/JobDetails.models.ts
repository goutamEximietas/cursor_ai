import { DataTypes } from 'sequelize';
import { sequelize } from "../connection.database";
export interface IJobDetails {
  jobDetailsID: number;
  title: string;
  band: string;
  grade: string;
}
export const JobDetails = sequelize.define(
  'JobDetail',
  {
    jobDetailsID: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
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
    timestamps: false
  });