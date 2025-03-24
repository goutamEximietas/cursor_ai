import dotenv from 'dotenv';
import express from 'express';
import App from './app';
import { envConfiguration } from './configs/env.config';
import {
  clearExpiredToken,
  getAllActiveUsersForEmailNotifications,
  sendEmailNotification,
  uploadBackUpReportForApplicationsInRequisitions,
} from './services/cronJobs.service';

import './configs/global.config';
import logger from './logger';
// import { dbConnection } from './database/connection.database';

// dotEnv configuration
dotenv.config();

// App declaration
let app = express();

// global express configuration
app.use(express.json());

app = App({ app });

const port = Number(envConfiguration?.PORT ?? 5000);

app.use(express.json());
// app.use('/requisitions',requisitionRoutes); //routes for requisitions

// dbConnection();

app.listen(port, () => {
  logger.info(`[server]: Server is running at http://localhost:${port}`);
});

//cronjobs
clearExpiredToken();
// sendEmailNotification();
uploadBackUpReportForApplicationsInRequisitions();
getAllActiveUsersForEmailNotifications();
