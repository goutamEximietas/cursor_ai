import { Express, Request, Response } from 'express';
import requisitionRoute from './routes/requisition.routes';
import ErrorHandler from './handlers/ErrorResponseHandler';
import customResponse from './routes/middleware/customResponse.middleware';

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
  app.use(customResponse);

  // route-middlewares
  app.use('/requisition', requisitionRoute());

  // post-route middlewares
  app.use(ErrorHandler);

  return app;
}

export default App;
