import { NextFunction,Request,Response } from "express";
import { oauth2Client } from "../users.routes";

export async function refreshTokenMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { expiry_date } = oauth2Client.credentials;
      if (!expiry_date || expiry_date < Date.now() + 60000) {
        const { credentials } = await oauth2Client.refreshAccessToken();
        oauth2Client.setCredentials(credentials);
      }
      next();
    } catch (error) {
      console.error('Error refreshing access token:', error);
      res.status(500).json({ error: 'Failed to refresh access token.' });
    }
  }