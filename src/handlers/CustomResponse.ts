import { Response } from 'express';

export default {
  success: (res: Response) => {
    return (message: string, data: any, status?: number) => {
      const response = res.status(status ?? 200).json({
        success: true,
        message: message,
        data: data,
      });
      return response;
    };
  },
  error: (res: Response) => {
    return (
      message: string,
      data: any,
      errorCode?: string,
      status?: number,
    ) => {
      const response = res.status(status ?? 500).json({
        success: false,
        message: message,
        data: data,
        code: errorCode,
      });
      return response;
    };
  },
};
