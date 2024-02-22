//user routes
import { NextFunction, Request, Response, Router } from 'express';
import { User } from '../database/models/User.models';
import UserService from '../services/User.service';
const OAuth2Strategy = require("passport-google-oauth2").Strategy
import {generateJWTToken,verifyJWTToken} from '../utils/jwt.utils'
import { envConfiguration } from '../configs/env.config';
import passport from "passport"
import { JwtPayload } from 'jsonwebtoken';
require('dotenv').config()

const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;

passport.use(new OAuth2Strategy({
    clientID:clientId,
    clientSecret:clientSecret,
    callbackURL:"/auth/google/callback",
    scope:["profile","email"]
  },
  async(accessToken:string,refreshToken:string,profile:any,done:(a:any,b:any)=>{})=>{
    try {
      return done(null,profile._json)
    } catch (error) {
      return done(error,null)
    }
}))

passport.serializeUser((user:any,done:(a:any,b:object)=>void)=>{
done(null,user);
})

passport.deserializeUser((user:any,done:(a:any,b:object)=>{})=>{
done(null,user);
})

function user() {
  const router = Router();
  const service = new UserService();

  router.get("/auth/google",passport.authenticate("google",{scope:["profile","email"]}))

  router.get("/auth/google/callback",passport.authenticate("google",{
    // successRedirect:"http://localhost:3000/dashboard",
    successRedirect:"/user/authentication",
    failureRedirect:"http://localhost:3000/login"
  }))

  router.get("/user/authentication", async (req: Request, res: Response,next:NextFunction) => {
    try {
      if ((req as any).isAuthenticated()) {
        const userProfile = (req as any).user;
        let userDetails = service.readUser(userProfile.email);
        if (!userDetails) {
          throw new Error('Error while Reading user!');
        }
        const email = (userDetails as any).email;
        const role = (userDetails as any).role;

        const payload:User = {
          email: email,
          role: role,
        };
        const accessTokenResponse = generateJWTToken({
          payload,
          secret: envConfiguration.JWT_SECRET,
          type: 'access',
        });
        if (!accessTokenResponse.success) {
          throw Error('Unable to generate access token');
        }
        const refreshTokenResponse = generateJWTToken({
          payload,
          secret: envConfiguration.REFRESH_TOKEN_SECRET,
          type: 'refresh',
        });
        if (!refreshTokenResponse.success) {
          throw Error('Unable to generate refresh token');
        }
        const token:Record<string,string> = {
          accessToken: accessTokenResponse.data.token,
          refreshToken: refreshTokenResponse.data.token,
        };

        const tokensArray=userDetails?.token??[];

        userDetails={...userDetails,token:[...tokensArray, refreshTokenResponse.data.token]}
        const response: User = service.updateUser(userDetails);
        if (!response) {
          throw new Error('Error while creating user!');
        }        
        res.success("Login Successfully",token,200);
      } else {
        res.error("Login Failed", null, 'UR-AUTH-1')
      }
    } catch (err: any) {
      next(err);
    }
  });

  router.get('/token/refresh',(req:Request,res:Response,next:NextFunction)=>{
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.error('No refresh token found in body',null,'UR-RT-1',400)
      }
      const decodedToken: {
        success: boolean;
        message: string;
        data: string | JwtPayload | null; //see this part for the JwtPayload interface
      } | null = verifyJWTToken(
        refreshToken,
        envConfiguration.REFRESH_TOKEN_SECRET,
      );
      if (!decodedToken || !decodedToken.success) {
        return res.error('Refresh token Expired',null,'UR-RT-2',401)
      }
      const payload = decodedToken?.data as JwtPayload; // see this part for the JwtPayload interface
      const { email, role } = payload;
      let userDetails = service.readUser(email);

      if(!userDetails){
        throw new Error('Error while Reading user!');
      }
      console.log(userDetails)
      //here user id check to be done
      if (
        !userDetails?.email ||
        !userDetails?.token?.includes(
          refreshToken,
        )
      ) {
        return res.error('Invalid refresh token',null,'UR-RT-3',401)
      }
      //create access token and refresh token and new payload has to be created from the user table of db
      const newPayload = {
        email,
        role,
      };
      const accessTokenResponse = generateJWTToken({
        payload: newPayload,
        secret: envConfiguration.JWT_SECRET,
        type: 'access',
      });
      if (!accessTokenResponse.success) {
        throw Error('Unable to generate access token');
      }
      const refreshTokenResponse = generateJWTToken({
        payload: newPayload,
        secret: envConfiguration.REFRESH_TOKEN_SECRET,
        type: 'refresh',
      });
      if (!refreshTokenResponse.success) {
        throw Error('Unable to generate refresh token');
      }
      //call db and store the session detials
      //for now just storing it in constant section
      const tokensArray=userDetails?.token??[];

      userDetails={...userDetails,token:[...tokensArray, refreshTokenResponse.data.token]}
      const response: User = service.updateUser(userDetails);
      if (!response) {
        throw new Error('Error while updating user!');
      }        
      const token:Record<string,string> = {
        accessToken: accessTokenResponse.data.token,
        refreshToken: refreshTokenResponse.data.token,
      };
      return res.success("Successfully logged in",token,200);
    } catch (error: any) {
        next(error);
      }
    });
  return router;
}

export default user;