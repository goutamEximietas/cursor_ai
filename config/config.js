

require('dotenv').config()

module.exports = {
  development: {
    dialect: 'postgres', // or 'mysql', 'sqlite', etc.
    host: process.env.DATABASE_HOST, // your database host
    username: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    port: process.env.DATABASE_PORT || 5432, 
  },
  staging: {
    dialect: 'postgres', // or 'mysql', 'sqlite', etc.
    host: process.env.DATABASE_HOST, // your database host
    username: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
  },
  production: {
    dialect: 'postgres', // or 'mysql', 'sqlite', etc.
    host: process.env.DATABASE_HOST, // your database host
    username: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
  }
}

console.log('Database configuration loaded:', {
  host: process.env.DATABASE_HOST,
  username: process.env.DATABASE_USERNAME,
  database: process.env.DATABASE_NAME,
  environment: process.env.NODE_ENV || 'development',
  password: process.env.DATABASE_PASSWORD
});
