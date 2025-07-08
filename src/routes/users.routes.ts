//user routes
import { NextFunction, Request, Response, Router } from 'express';
import { Auth } from 'googleapis';
import { JwtPayload } from 'jsonwebtoken';
import passport from 'passport';
import { IUser } from 'utils/interfaces';
import { envConfiguration } from '../configs/env.config';
import { UserAttributes } from '../database/models/User.models';
import UserService from '../services/User.service';

import {
  callbackURL,
  DOMAIN_NAME,
  envMapper,
  roles,
  successRedirectURLForCallback,
} from '../utils/constants.utils';
import { getTokenFromHeader } from '../utils/functions.utils';
import { generateJWTToken, verifyJWTToken } from '../utils/jwt.utils';
import { addToken, getAllTokens } from '../utils/revokedTokens.utils';
import { updateReporteeSchema } from '../validations/admin.validation';
import auth from './middleware/auth.middleware';
const OAuth2Strategy = require('passport-google-oauth2').Strategy;
const { sequelize } = require('../../models/index');
require('dotenv').config();

const userService = new UserService();
const clientId = envConfiguration.CLIENT_ID;
const clientSecret = envConfiguration.CLIENT_SECRET;
export const oauth2Client = new Auth.OAuth2Client(
  clientId,
  clientSecret,
  callbackURL[process?.env?.NODE_ENV ?? ''],
  // 'http://localhost:5000/auth/google/callback',
);

passport.use(
  new OAuth2Strategy(
    {
      clientID: clientId,
      clientSecret: clientSecret,
      session: false,
      // callbackURL: 'http://localhost:5000/auth/google/callback',
      callbackURL: callbackURL[process?.env?.NODE_ENV ?? ''],
      scope: ['profile', 'email'],
      // access_type: 'offline',
      prompt: 'consent',
    },
    async (
      accessToken: string,
      refreshToken: string,
      profile: any,
      done: (a: any, b: any) => {},
    ) => {
      try {
        return done(null, profile._json);
      } catch (error) {
        return done(error, null);
      }
    },
  ),
);

passport.serializeUser((user: any, done: (a: any, b: object) => void) => {
  done(null, user);
});

passport.deserializeUser((user: any, done: (a: any, b: object) => {}) => {
  done(null, user);
});

function user() {
  const router = Router();
  const service = new UserService();

  router.get('/auth/google', (req, res) => {
    const redirectUrl = req?.query?.redirect ?? '';
    const authUrl = oauth2Client.generateAuthUrl({
      // access_type: 'offline',
      scope: ['profile', 'email'],
      prompt: 'consent',
      state: JSON.stringify({ redirectUrl }),
      // include_granted_scopes: true,
    });
    res.redirect(authUrl);
  });

  router.get(
    '/auth/google/callback',
    passport.authenticate('google', {
      prompt: 'consent',
      // successRedirect:
      //   successRedirectURLForCallback[process?.env?.NODE_ENV ?? ''],
      failureRedirect: `https://${envMapper[envConfiguration?.ENVIRONMENT ?? 'development']}.${process.env.DOMAIN_NAME}`,
    }),
    (req, res) => {
      const state = JSON.parse(req.query.state as string);
      const redirectUrl =
        state.redirectUrl ||
        'https://www.xceedhire.eximietasdesign.online/home';

      res.redirect(
        `${successRedirectURLForCallback[process?.env?.NODE_ENV ?? '']}?redirect=${encodeURIComponent(redirectUrl)}`,
      );
    },
  );

  router.get(
    '/user/authentication',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const redirectUrl = req?.query?.redirect ?? '';
        if ((req as any).isAuthenticated()) {
          const userProfile = (req as any)?.user ?? '';
          if (!userProfile) {
            return res.error('Unable to read user profile', null, 'UR-1', 500);
          }
          const userEmail = userProfile?.email ?? '';
          if (!userEmail) {
            return res.error('Email is unable to fetch', null, 'UR-2', 500);
          }
          let userDetails = await service.readUser(userEmail);
          if (!userDetails) {
            userDetails = await service.createUser(userProfile);
            if (!userDetails) {
              return res.error('Unable to create a User', null, 'UR-3', 500);
            }
          }
          const email = (userDetails as any)?.email ?? '';
          const role = (userDetails as any)?.role ?? '';
          const isUserValid = (userDetails as any)?.isUserValid ?? '';
          const name = (userDetails as any)?.name ?? '';
          if (!email || !role || !isUserValid || !name) {
            return res.error(
              'Unable to fetch something from User Details',
              null,
              'UR-4',
              500,
            );
          }
          const payload: UserAttributes = {
            email: email,
            name: name,
            role: role,
            isUserValid: isUserValid,
          };
          const accessTokenResponse = generateJWTToken({
            payload,
            secret: envConfiguration?.JWT_SECRET ?? '',
            type: 'access',
          });
          if (!(accessTokenResponse?.success ?? '')) {
            return res.error(
              'Unable to generate access token',
              null,
              'UR-5',
              500,
            );
          }
          const refreshTokenResponse = generateJWTToken({
            payload,
            secret: envConfiguration?.REFRESH_TOKEN_SECRET ?? '',
            type: 'refresh',
          });
          if (!(refreshTokenResponse?.success ?? '')) {
            return res.error(
              'Unable to generate refresh token',
              null,
              'UR-6',
              500,
            );
          }
          userDetails.token = refreshTokenResponse?.data?.token ?? '';
          const response: Promise<UserAttributes | undefined> =
            service.updateUser(userDetails as any);
          if (!response) {
            throw new Error('Error while updating user!');
          }
          const domainName = req.hostname;
          if (domainName.includes('localhost')) {
            res.header(
              'Authorization',
              `Bearer ${accessTokenResponse?.data?.token ?? ''}`,
            );
            res.cookie(
              'refreshToken',
              refreshTokenResponse?.data?.token ?? '',
              {
                // httpOnly: true,
                maxAge: 3600 * 1000 * 24 * 4, //4days
                // maxAge: 3600 * 1000 * 2, //4days
                domain: domainName,
                secure: true,
                // sameSite: 'strict',
              },
            );
            res.cookie('accessToken', accessTokenResponse?.data?.token ?? '', {
              // httpOnly: true,
              maxAge: 3600 * 1000 * 24 * 4, //4 days
              // maxAge: 3600 * 1000, //4dayss
              domain: domainName,
              secure: true,
              // sameSite: 'strict',
            });
            res.redirect(redirectUrl as string);
            // res.redirect(`http://localhost:3000/home`);
          } else if (!domainName.includes('localhost')) {
            res.header(
              'Authorization',
              `Bearer ${accessTokenResponse?.data?.token ?? ''}`,
            );
            res.cookie(
              'refreshToken',
              refreshTokenResponse?.data?.token ?? '',
              {
                // httpOnly: true,
                maxAge: 3600 * 1000 * 24 * 4, //4days
                domain: process.env.DOMAIN_NAME,
                secure: true,
                // sameSite: 'strict',
              },
            );
            res.cookie('accessToken', accessTokenResponse?.data?.token ?? '', {
              // httpOnly: true,
              maxAge: 3600 * 1000 * 24 * 4, //4days
              domain: process.env.DOMAIN_NAME,
              secure: true,
              // sameSite: 'strict',
            });
            // res.redirect(
            //   `https://${envMapper[process.env.NODE_ENV ?? 'production']}.${process.env.DOMAIN_NAME}/home`,
            // );
            res.redirect(redirectUrl as string);
          } else {
            res.error('Login Failed', null, 'UR-AUTH-1', 401);
          }
        } else {
          res.error('Unauthorized by Google', null, 'UR_AUTH-2', 401);
        }
      } catch (err: any) {
        next(err);
      }
    },
  );

  router.post(
    '/token/refresh',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { refreshToken } = req?.body ?? { refreshToken: '' };
        if (!refreshToken) {
          return res.error(
            'No refresh token found in body',
            null,
            'UR-RT-1',
            400,
          );
        }
        const decodedToken: {
          success: boolean;
          message: string;
          data: string | JwtPayload | null;
        } | null = verifyJWTToken(
          refreshToken,
          envConfiguration?.REFRESH_TOKEN_SECRET ?? '',
        );
        if (!decodedToken || !decodedToken?.success) {
          return res.error('Refresh token Expired', null, 'UR-RT-2', 401);
        }
        const payload = decodedToken?.data as JwtPayload;
        const { email = '', role = '', isUserValid = '', name = '' } = payload;
        if (!email || !role || !isUserValid || !name) {
          return res.error(
            'Something is missing from payload',
            null,
            'INTERNAL_SERVER_ERROR',
            500,
          );
        }
        let userDetails = await service.readUser(email);
        if (!userDetails) {
          throw new Error('Error while Reading user!');
        }
        //here user id check to be done
        if (
          !(userDetails as any)?.email ||
          (userDetails as any)?.token !== refreshToken
        ) {
          return res.error('Invalid refresh token', null, 'UR-RT-3', 401);
        }
        //create access token and refresh token and new payload has to be created from the user table of db
        const newPayload = {
          email,
          name,
          role,
          isUserValid,
        };
        const accessTokenResponse = generateJWTToken({
          payload: newPayload,
          secret: envConfiguration?.JWT_SECRET ?? '',
          type: 'access',
        });
        if (!(accessTokenResponse?.success ?? '')) {
          return res.error(
            'Unable to generate access token',
            null,
            'UR-RT-4',
            500,
          );
        }
        const refreshTokenResponse = generateJWTToken({
          payload: newPayload,
          secret: envConfiguration?.REFRESH_TOKEN_SECRET ?? '',
          type: 'refresh',
        });
        if (!(refreshTokenResponse?.success ?? '')) {
          return res.error(
            'Unable to generate refresh token',
            null,
            'UR-RT-5',
            500,
          );
        }
        userDetails['token'] = refreshTokenResponse?.data?.token ?? '';
        const response: UserAttributes | undefined =
          await service.updateUser(userDetails);
        if (!response) {
          throw new Error('Error while updating user!');
        }
        const tokenData = {
          accessToken: accessTokenResponse?.data?.token ?? '',
          refreshToken: refreshTokenResponse?.data?.token ?? '',
        };
        res.cookie('refreshToken', refreshTokenResponse?.data?.token ?? '', {
          // httpOnly: true,
          maxAge: 3600 * 1000 * 24 * 4, //4days
          domain: process.env.DOMAIN_NAME,
          secure: true,
          // sameSite: 'strict',
        });
        res.cookie('accessToken', accessTokenResponse?.data?.token ?? '', {
          // httpOnly: true,
          maxAge: 3600 * 1000 * 24 * 4, //4days
          domain: process.env.DOMAIN_NAME,
          secure: true,
          // sameSite: 'strict',
        });
        return res.success(
          'Successfully token get generated and logged in',
          { ...tokenData },
          200,
        );
      } catch (error: any) {
        next(error);
      }
    },
  );
  router.post(
    '/logout',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        // const { refreshToken } = req?.body ?? { accessToken: "", refreshToken: "" };
        const { email } = req.user as IUser;
        let userDetails = await service.readUser(email);
        if (!userDetails) {
          throw new Error('Error while Reading user!');
        }
        const authHeader = req?.headers?.authorization ?? '';
        const currentAccessToken = getTokenFromHeader(authHeader);
        if (currentAccessToken !== '') {
          const allTokens = getAllTokens();
          addToken(currentAccessToken, allTokens);
        }
        // if (refreshToken !== userDetails.token) throw Error('Invalid refresh token')
        userDetails.token = null;
        const updateTokenResponse = await service.updateUser(userDetails);
        if (!updateTokenResponse)
          return res.error(
            'Unable to update the user token',
            null,
            'UR-LO-1',
            500,
          );
        res.clearCookie('accessToken', {
          expires: new Date(1),
          domain: DOMAIN_NAME,
          secure: true,
          path: '/',
        });
        res.clearCookie('refreshToken', {
          path: '/',
          expires: new Date(1),
          domain: DOMAIN_NAME,
          secure: true,
        });
        res.clearCookie('connect.sid', {
          path: '/',
          domain: DOMAIN_NAME,
        });
        res.success('Logged out successfully', null, 200);
      } catch (error) {
        next(error);
      }
    },
  );
  router.patch(
    '/validity',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction();
      try {
        const { emailID = '', newOwnerEmail } = req?.body ?? {};
        const { role = '' } = req.user as IUser;
        if (![roles.HEAD_HR, roles.ADMIN].includes(role)) {
          await transaction.rollback();
          return res.error('Unauthorized Access', null, 'US-PA-1', 500);
        }
        const disableUserUpdateResponse =
          await service.updateUserValidityStatus(
            '',
            emailID,
            newOwnerEmail,
            transaction,
          );
        if (!disableUserUpdateResponse) {
          await transaction.rollback();
          return res.error(
            'Unable to update user validity status',
            null,
            'US-PA-2',
            500,
          );
        }
        await transaction.commit();
        return res.success(
          'Successfully changed the validity of user',
          disableUserUpdateResponse,
          200,
        );
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  //to update the manager of a recruiter
  router.patch(
    '/user/manager',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction();
      try {
        const { role = '' } = req.user as IUser;
        if (![roles.HEAD_HR, roles.ADMIN].includes(role)) {
          await transaction.rollback();
          return res.error('Unauthorized Access', null, 'UR-M-01', 500);
        }
        const errorValidation = updateReporteeSchema.validate(req?.body ?? {});
        if (errorValidation?.error) {
          const errorData = errorValidation?.error.details.map(
            (detail) => detail.message,
          );
          await transaction.rollback();
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'UR-M-02',
            400,
          );
        }
        const { managerEmail = null, reporteeEmails = [] } =
          errorValidation?.value ?? {};

        const response = await userService.updateReporteesForManager(
          managerEmail,
          Array.from(new Set(reporteeEmails)),
          transaction,
        );
        await transaction.commit();
        return res.success('Updated Successfully', { managerEmail, response });
      } catch (error) {
        await transaction.rollback();
        next(error);
      }
    },
  );
  return router;
}

export default user;
