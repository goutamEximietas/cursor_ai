import cookieParser from 'cookie-parser';
import cors from 'cors';
import { Express } from 'express';
import session from 'express-session';
import passport from 'passport';
import { envConfiguration } from './configs/env.config';
import { successRedirectURLForCallback, callbackURL } from './utils/constants.utils'
import dbConnection from './database/index.database';
import ErrorResponseHandler from './handlers/ErrorResponseHandler';
import logger from './logger';
import customResponseMiddleware from './routes/middleware/customResponse.middleware';
import { fetchPanelistEmails } from './utils/functions.utils';
require('dotenv').config();
import { useRoutes } from './routes/index.routes';
interface IApp {
  app: Express;
}

function App(params: IApp): Express {
  const { app } = params;
  dbConnection();
  // public  routes

  // pre-route middlewares
  app.use(customResponseMiddleware);

  app.use(
    cors({
      origin: true,
      // origin: [
      //   '*',
      //   `https://dev.${process.env.DOMAIN_NAME}`,
      //   `https://stage.${process.env.DOMAIN_NAME}`,
      //   'http://localhost:3000',
      //   `https://dev.${process.env.DOMAIN_NAME}`,
      //   `https://xceedhire.${process.env.DOMAIN_NAME}`,
      //   `https://xceedhire.eximietasdesign.online`,
      //   `https://www.xceedhire.eximietasdesign.online`,
      // ],
      methods: 'GET,POST,PUT,DELETE,PATCH',
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(
    session({
      secret: envConfiguration.SESSION_SECRET,
      resave: false,
      saveUninitialized: true,
    }),
  );
  app.use(passport.initialize());
  app.use(passport.session());

  // route-middlewares
  let initialRoute = '';
  if (envConfiguration.ENVIRONMENT == 'development') {
    initialRoute = '/xceedhire';
  }

  useRoutes(app, initialRoute);


  // post-route middlewares
  app.use(ErrorResponseHandler);
  // store panelists in an array when server starts
  fetchPanelistEmails();

  // logger.error("error");
  logger.warn('warn');
  logger.info('info');
  logger.verbose('verbose');
  logger.debug('debug');
  logger.silly('silly');

  return app;
}

export default App;
