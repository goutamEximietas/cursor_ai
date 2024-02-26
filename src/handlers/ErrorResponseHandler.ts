import { Response, Request, NextFunction } from 'express';
export default function (err: any, req: Request, res: Response, next:NextFunction)  {
  console.log({err})
  const errStatus = err.statusCode || 500;
  const errMsg = err.message || 'Something went wrong';
  res.status(errStatus).json({
    success: false,
    data: null,
    message: errMsg,
    stack: process.env.NODE_ENV === 'development' ? err.stack : {},
  });
}
