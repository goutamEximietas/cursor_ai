// // Import necessary modules and types from Sequelize and Sequelize DataTypes
// import { DataTypes } from 'sequelize';
// import {sequelize} from '../connection.database';
// import { fetchPanelistEmails } from '../../utils/functions.utils';
// // Define the interface for the User model attributes
export interface UserAttributes {
  email: string;
  name: string;
  role: string;
  isUserValid: boolean;
  token?: string | null;
  googleAccessToken?: string | null;
  googleRefreshToken?: string | null;
}
export interface UserToken {
  accessToken: string;
  refreshToken: string;
  imageURL: string;
}
// // Define the User model
// export const User = sequelize.define('User', {
//   email: {
//     type: DataTypes.STRING,
//     allowNull:false,
//     unique: true,
//     primaryKey: true,
//   },
//   name:{
//     type:DataTypes.STRING,
//     allowNull:false,
//   },
//   role: {
//     type: DataTypes.STRING,
//     allowNull: true,
//   },
//   isUserValid: {
//     type: DataTypes.BOOLEAN,
//     allowNull: false,
//   },
//   token:{
//     type: DataTypes.TEXT,
//     allowNull: true,
//   }
// },{
//   timestamps: false
// });

// User.afterCreate(async (user, options) => {
//   fetchPanelistEmails();
// });