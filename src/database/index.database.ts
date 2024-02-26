import {sequelize} from "./connection.database";

const dbConnection = () => {
    sequelize.sync().then(() => {
    console.log("Database is ready");
  });
};


export default dbConnection;