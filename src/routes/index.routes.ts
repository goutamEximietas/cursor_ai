import { Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import { envConfiguration } from '../configs/env.config';
import * as swaggerDocument from '../swagger.json';
import applicationRoute from './application.routes';
import applicationsRoute from './applications.routes';
import candidateRoute from './candidate.routes';
import candidatesRoute from './candidates.routes';
import feedbackRoute from './feedback.routes';
import interviewRoute from './interview.routes';
import interviewsRoute from './interviews.routes';
import masterRoutes from './master.routes';
import auth from './middleware/auth.middleware';
import reportRoute from './reports.routes';
import requisitionRoute from './requisition.routes';
import requisitionsRoute from './requisitions.routes';
import supportRoutes from './support.routes';
import userRoute from './users.routes';
import adminRoutes from './admin.routes';
require('dotenv').config();

export function useRoutes(app: Application, initialPath: string = '/') {
  app.use(`${initialPath}`, userRoute());
  app.use(`${initialPath}/application`, auth, applicationRoute());
  app.use(`${initialPath}/applications`, auth, applicationsRoute());
  app.use(`${initialPath}/requisition`, auth, requisitionRoute());
  app.use(`${initialPath}/requisitions`, auth, requisitionsRoute());
  app.use(`${initialPath}/candidate`, candidateRoute());
  app.use(`${initialPath}/interview`, interviewRoute());
  app.use(`${initialPath}/interviews`, interviewsRoute());
  app.use(`${initialPath}/interview/feedback`, feedbackRoute());
  app.use(`${initialPath}/reports`, auth, reportRoute());

  app.use(`${initialPath}/candidates`, candidatesRoute());
  app.use(`${initialPath}/master`, auth, masterRoutes());
  app.use(`${initialPath}/admin`, auth, adminRoutes());
  app.use(`${initialPath}/support`, auth, supportRoutes());

  // Swagger documentation route
  // if (envConfiguration.ENVIRONMENT !== envConfiguration.PROD_ENVIRONMENT_NAME) {
  //   app.use(
  //     `${initialPath}/api-docs`,
  //     swaggerUi.serve,
  //     swaggerUi.setup(swaggerDocument),
  //   );
  // }
  // 404 Error handling
  app.use((req, res, next) => {
    // console.log({ req })
    if (req.originalUrl === `${initialPath}` || req.originalUrl === `/`) {
      // if (
      //   envConfiguration.ENVIRONMENT !== envConfiguration.PROD_ENVIRONMENT_NAME
      // )
      //   res.redirect(`${initialPath}/api-docs`);
      res.status(404).send('404 Page Not Found');
    } else {
      res.status(404).send('404 Page Not Found');
    }
  });
}
