import dotenv from 'dotenv';
dotenv.config();

export const envConfiguration = {
  PORT: process.env.PORT ?? 5000,
  ENVIRONMENT: process.env.NODE_ENV ?? 'development',
  JWT_SECRET: process.env.JWT_SECRET ?? '',
  REFRESH_TOKEN_SECRET: process?.env?.REFRESH_TOKEN_SECRET ?? '',
  AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
  AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
  AWS_SIGNATURE_VERSION: process.env.AWS_SIGNATURE_VERSION,
  AWS_REGION: process.env.AWS_REGION,
  AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME,
  DEV_ENVIRONMENT_NAME: 'development',
  PROD_ENVIRONMENT_NAME: 'production',
  SESSION_SECRET: process.env?.SESSION_SECRET ?? 'Testing',
  DIALECT: process.env.DB_DIALECT ?? 'postgres',
  DB_HOST: process.env.DB_HOST ?? '',
  POSTGRES_USER: process.env.POSTGRES_USER ?? '',
  POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD ?? '',
  PREFIX_ROUTE: process.env.PREFIX_ROUTE ?? '',
  DOMAIN_NAME: process.env.DOMAIN_NAME ?? '',
  CLIENT_ID: process.env.CLIENT_ID ?? '',
  CLIENT_SECRET: process.env.CLIENT_SECRET ?? '',
  DOMAIN_PREFIX: process.env.DOMAIN_PREFIX ?? '',
  SUPPORT_EMAIL: process.env.SUPPORT_EMAIL ?? '',
  SOURCEEMAIL: process.env.SOURCEEMAIL ?? '',
};
