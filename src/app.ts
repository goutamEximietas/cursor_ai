import { Express, Request, Response } from 'express';
import requisitionRoute from './routes/requisition.routes';
import candidateRoute from './routes/candidate.routes';
import customResponseMiddleware from './routes/middleware/customResponse.middleware';
import ErrorResponseHandler from './handlers/ErrorResponseHandler';

interface IApp {
  app: Express;
}

function App(params: IApp): Express {
  const { app } = params;

  // public  routes
  app.get('/', (req: Request, res: Response) => {
    res.send('Express and Ts Testing');
  });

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
