import express, { Express, Request, Response } from "express";
import dotenv from "dotenv";
import { envConfiguration } from "./configs/env.config";

dotenv.config();

const app: Express = express();
const port =envConfiguration.PORT

app.get("/", (req: Request, res: Response) => {
  res.send("Express and Ts Testing");
});

app.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
});