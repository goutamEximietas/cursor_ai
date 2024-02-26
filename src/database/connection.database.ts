// import { envConfiguration } from "configs/env.config";
import { Sequelize } from "sequelize";

// Create a Sequelize instance representing your database connection
const sequelize = new Sequelize({
    dialect: 'postgres', // or 'mysql', 'sqlite', etc.
    host: 'localhost',    // your database host
    username: 'postgres',
    password: 'postgres',
    database: 'xceedHire',
  });
export default sequelize;