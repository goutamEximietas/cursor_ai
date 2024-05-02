import { Express } from 'express';
import cors from 'cors'
import session from "express-session"
import passport from "passport"
import swaggerUi from 'swagger-ui-express';
import ErrorResponseHandler from './handlers/ErrorResponseHandler';
import candidateRoute from './routes/candidate.routes';
import candidatesRoute from './routes/candidates.routes';
import customResponseMiddleware from './routes/middleware/customResponse.middleware';
import requisitionRoute from './routes/requisition.routes';
import requisitionsRoute from './routes/requisitions.routes';
import userRoute from './routes/users.routes';
import applicationsroute from './routes/applications.routes'
import applicationRoute from './routes/application.routes';
import interviewRoute from './routes/interview.routes';
import interviewsRoute from './routes/interviews.routes';
import feedbackRoute from './routes/feedback.routes';
import * as swaggerDocument from './swagger.json';
import { envConfiguration } from './configs/env.config';
import dbConnection from './database/index.database';
import auth from './routes/middleware/auth.middleware'
import masterRoutes from './routes/master.routes';
require('dotenv').config();
import cookieParser from 'cookie-parser';
import { DOMAIN_NAME } from './utils/constants.utils';
import logger from './logger';
import { fetchPanelistEmails } from './utils/functions.utils';
import reportRoute from './routes/reports.routes';


interface IApp {
  app: Express;
}

function App(params: IApp): Express {
  const { app } = params;
  dbConnection();
  // public  routes

  // pre-route middlewares
  app.use(customResponseMiddleware);
  
  app.use(cors({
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
    methods: "GET,POST,PUT,DELETE,PATCH",
    credentials: true
  }))
  app.use(cookieParser())
  app.use(session({
      secret: envConfiguration.SESSION_SECRET,
      resave: false,
      saveUninitialized: true,
  }))
  app.use(passport.initialize())
  app.use(passport.session())

  // route-middlewares
  app.use('/xceedhire', userRoute())
  app.use('/xceedhire/application', auth, applicationRoute())
  app.use('/xceedhire/applications', auth, applicationsroute())
  app.use('/xceedhire/requisition', auth, requisitionRoute());
  app.use('/xceedhire/requisitions', auth, requisitionsRoute())
  app.use('/xceedhire/candidate', candidateRoute());
  app.use('/xceedhire/interview', interviewRoute());
  app.use('/xceedhire/interviews', interviewsRoute());
  app.use('/xceedhire/interview/feedback', feedbackRoute());
  app.use("/xceedhire/reports", auth, reportRoute())

  app.use('/xceedhire/candidates', candidatesRoute());
  app.use('/xceedhire/master', masterRoutes());

  // Swagger documentation route
  app.use('/xceedhire/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  // 404 Error handling
  app.use((req, res, next) => {
    if (req.originalUrl === '/xceedhire') {
      res.redirect('/xceedhire/api-docs');
    }else{
      res.status(404).send("404 Page Not Found");
    }
  });

  // post-route middlewares
  app.use(ErrorResponseHandler);
  // store panelists in an array when server starts
  fetchPanelistEmails();

  // logger.error("error");
  logger.warn("warn");
  logger.info("info");
  logger.verbose("verbose");
  logger.debug("debug");
  logger.silly("silly");


  return app;
}

export default App;
