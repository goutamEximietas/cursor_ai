import { NextFunction, Request, Response } from 'express';

interface ICustomResponse {
  success: boolean;
  message: string;
  data: any;
  code?: string;
}

export default function (req: Request, res: Response, next: NextFunction) {
  if (res?.locals?.data) {
    const { status, message, data } = res.locals;
    const response: ICustomResponse = {
      success: status ?? false,
      message: message ?? '',
      data: data ?? {},
    };
    if (res?.locals?.errorCode) {
      response['code'] = res?.locals?.errorCode ?? '';
    }
    res.json(response);
    next();
  }
}
