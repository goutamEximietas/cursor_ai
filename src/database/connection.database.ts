import { Sequelize } from 'sequelize';
require('dotenv').config();

// Create a Sequelize instance representing your database connection
export const sequelize = new Sequelize({
    dialect: 'postgres', // or 'mysql', 'sqlite', etc.
    host: 'localhost',    // your database host
    username: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
  });

// export const dbConnection = ()=>{
//   sequelize.sync().then(() => {
//     console.log("Database is ready");
//   });
// }
