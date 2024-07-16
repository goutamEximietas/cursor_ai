import { Response } from 'express';

export const successResponse = (
  res: Response,
  code: number,
  message: string,
  data: any,
) => {
  return res.status(code).json({
    success: true,
    message: message,
    data: data,
  });
};

export const serverError = (res: Response, code: string) => {
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    code: code,
  });
};
export const errorResponse = (res: Response, code: number, message: string) => {
  return res.status(code).json({
    success: false,
    message: message,
  });
};
