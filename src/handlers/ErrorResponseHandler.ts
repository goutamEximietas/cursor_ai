import { Response, Request, NextFunction } from 'express';
import logger from '../logger';
export default function (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const apiRoute = req?.url ?? 'Cannot find request URL';
  const errStatus = err.statusCode || 500;
  const errMsg = err.message || 'Something went wrong';
  const errorCode = err.code;
  logger.error({
    message: `${errMsg} - Route: ${apiRoute}`,
    method: req?.method ?? 'Cannot find method name',
    code: errorCode ?? 'Custom error response has not been made for this error',
    statusCode: errStatus,
  });
  res.status(errStatus).json({
    success: false,
    data: null,
    code: errorCode,
    message: errMsg,
    stack: process.env.NODE_ENV === 'development' ? err.stack : {},
  });
}
