import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import ErrorResponseHandler from './handlers/ErrorResponseHandler';
import candidateRoute from './routes/candidate.routes';
import customResponseMiddleware from './routes/middleware/customResponse.middleware';
import requisitionRoute from './routes/requisition.routes';
import * as swaggerDocument from './swagger.json';

interface IApp {
  app: Express;
}

function App(params: IApp): Express {
  const { app } = params;

  // public  routes

  // pre-route middlewares
  app.use(customResponseMiddleware);

  // route-middlewares
  app.use('/requisition', requisitionRoute());
  app.use('/candidate', candidateRoute());

  app.use('/', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // post-route middlewares
  app.use(ErrorResponseHandler);


  return app;
}

export default App;
