import { NextFunction, Request, Response } from 'express';
// import { oauth2Client } from '../users.routes';
import UserService from '../../services/User.service';
import { UserAttributes } from 'database/models/User.models';

const userService = new UserService();

export async function refreshTokenMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    // const user: any = req?.user ?? {};
    // const userDetails = await userService.readUser(
    //   (user?.email ?? '') as string,
    // );
    // const { googleAccessToken, googleRefreshToken } =
    //   userDetails as UserAttributes;
    // oauth2Client.setCredentials({
    //   access_token: googleAccessToken,
    //   refresh_token: googleRefreshToken,
    // });
    // const { expiry_date } = oauth2Client.credentials;
    // if (!expiry_date || expiry_date < Date.now() + 60000) {
    //   const { credentials } = await oauth2Client.refreshAccessToken();
    //   const { access_token, refresh_token } = credentials;
    //   oauth2Client.setCredentials(credentials);
    //   const updatedUserDetailsObject = {
    //     ...userDetails,
    //     googleAccessToken: access_token,
    //     googleRefreshToken: refresh_token,
    //   };
    //   await userService.updateGoogleTokenOfUser(
    //     updatedUserDetailsObject as any,
    //   );
    // }
    next();
  } catch (error) {
    console.error('Error refreshing access token:', error);
    res.status(500).json({ error: 'Failed to refresh access token.' });
  }
}
