import { Express, Request, Response } from 'express';
import customResponse from './routes/middleware/customResponse.middleware';
import requisitionRoute from './routes/requisition.routes';

interface IApp {
  app: Express;
  port: number;
}

function App(params: IApp) {
  const { app, port } = params;

  app.get('/', (req: Request, res: Response) => {
    res.send('Express and Ts Testing');
  });

  // route-middlewares
  app.use('/requisition', requisitionRoute());

  // ending middlewares
  app.use(customResponse);

  app.listen(port, () => {
    console.log(`[server]: Server is running at http://localhost:${port}`);
  });
}

export default App;
