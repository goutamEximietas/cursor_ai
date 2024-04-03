import { Response, Request, NextFunction } from 'express';
import logger from '../logger';
export default function (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const apiRoute = req.url;
  const errStatus = err.statusCode || 500;
  const errMsg = err.message || 'Something went wrong';
  logger.error({
    message: `${errMsg} - Route: ${apiRoute}`,
    method: req.method,
    statusCode: errStatus,
  });
  res.status(errStatus).json({
    success: false,
    data: null,
    message: errMsg,
    stack: process.env.NODE_ENV === 'development' ? err.stack : {},
  });
}
