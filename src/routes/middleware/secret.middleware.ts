// middlewares/secretAuth.ts
import { Request, Response, NextFunction } from 'express';
import { envConfiguration } from '../../configs/env.config';
import { getTokenFromHeader } from '../../utils/functions.utils';

const secretAuth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers['authorization'];

    if (!authHeader) {
      return res.error(
        'Unauthorized - Secret not provided',
        null,
        'SA-A-1',
        401,
      );
    }

    const token = getTokenFromHeader(authHeader);
    if (token.length === 0) {
      return res.error('Invalid Authorization format', null, 'SA-A-2', 400);
    }
    if (token !== envConfiguration.SECRET_TOKEN) {
      return res.error('Invalid secret token', null, 'SA-A-3', 403);
    }

    next(); //pass the request to the next middleware or route handler
  } catch (error) {
    next(error); // pass any errors to the error handling middleware
  }
};

export default secretAuth;
