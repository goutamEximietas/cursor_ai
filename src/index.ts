import dotenv from 'dotenv';
import express from 'express';
import App from './app';
import { envConfiguration } from './configs/env.config';

dotenv.config();

const port = Number(envConfiguration?.PORT ?? 5000);
App({ app: express(), port });
