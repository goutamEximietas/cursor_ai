//jwt functions
import * as Jwt from 'jsonwebtoken';
import { envConfiguration } from '../configs/env.config';
const accessTokenExpiryTime =
  envConfiguration.ENVIRONMENT === envConfiguration.DEV_ENVIRONMENT_NAME
    ? '2d'
    : '2d';
const refreshTokenExpiryTime =
  envConfiguration.ENVIRONMENT === envConfiguration.DEV_ENVIRONMENT_NAME
    ? '2d'
    : '2d';

interface IGenerateJWTToken {
  payload: string | object | Buffer;
  secret: string;
  type: 'access' | 'refresh';
  algorithm?: 'HS256';
}
export const generateJWTToken = ({
  payload,
  secret,
  type,
  algorithm = 'HS256',
}: IGenerateJWTToken) => {
  try {
    let JWTToken = Jwt.sign(payload, secret, {
      expiresIn:
        type === 'access' ? accessTokenExpiryTime : refreshTokenExpiryTime,
      algorithm,
    });
    return {
      success: true,
      message: 'Successfully generated JWT Token',
      data: { token: JWTToken },
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message ?? 'Failed to generate JWT Token',
      data: error,
    };
  }
};
export const verifyJWTToken = (token: string, secret: string) => {
  try {
    const decodedToken = Jwt.verify(token, secret);
    return {
      success: true,
      message: 'JWT Token verified successfully',
      data: decodedToken,
    };
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      return null;
    } else if (error.name === 'JsonWebTokenError') {
      return {
        success: false,
        message: 'Invalid Token',
        data: null,
      };
    } else {
      throw error;
    }
  }
};
export const jwtSign = (payload: any, secret: string) => {
  return Jwt.sign(payload, secret);
};
