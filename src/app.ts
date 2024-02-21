import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import ErrorResponseHandler from './handlers/ErrorResponseHandler';
import candidateRoute from './routes/candidate.routes';
import customResponseMiddleware from './routes/middleware/customResponse.middleware';
import requisitionRoute from './routes/requisition.routes';
const swaggerDocument = require('./swagger.json');

interface IApp {
  app: Express;
}

function App(params: IApp): Express {
  const { app } = params;

  // public  routes
  app.use('/', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // pre-route middlewares
  app.use(customResponseMiddleware);

  // route-middlewares
  app.use('/requisition', requisitionRoute());
  app.use('/candidate', candidateRoute());

  // post-route middlewares
  app.use(ErrorResponseHandler);

  return app;
}

export default App;
