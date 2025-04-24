// auth
import { NextFunction, Request, Response } from 'express';
import { envConfiguration } from '../../configs/env.config';
import { getTokenFromHeader } from '../../utils/functions.utils';
import { verifyJWTToken } from '../../utils/jwt.utils';
import { isTokenInvalid } from '../../utils/revokedTokens.utils';

const auth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.error(
        'Unauthorized - Token not provided',
        null,
        'AM-A-1',
        401,
      );
    }
    const token = getTokenFromHeader(authHeader);
    if (token.length === 0) {
      return res.error('Invalid Authorization format', null, 'AM-A-2', 400);
    }

    if (isTokenInvalid(token)) {
      //to check if the users are logged out. If they are, then they cannot proceed
      return res.error(
        'Invalid Token, Already Revoked',
        null,
        'INVALID TOKEN',

        401,
      );
    }
    const response = verifyJWTToken(token, envConfiguration.JWT_SECRET);
    if (!response || response.success === false) {
      return res.error('Invalid Token', null, 'AM-A-2', 401);
    }
    (req as any).user = response?.data;
    next();
  } catch (error) {
    next(error);
  }
};

export default auth;
