// auth
import { Request, Response, NextFunction } from 'express';
import {verifyJWTToken} from '../../utils/jwt.utils'
import { envConfiguration } from '../../configs/env.config';
const blackListedToken = require('../../utils/revokedTokens.utils');

const auth = (req:Request,res:Response,next:NextFunction)=>{
    try {
        const token = req.headers['authorization'];
        if (!token) {
            return res.error('Unauthorized - Token not provided',null,'AM-A-1');
        }
        if (blackListedToken.includes(token)) {
            //to check if the users are logged out. If they are, then they cannot proceed
            throw Error("Invalid Token, Already Revoked");
        }
        const response = verifyJWTToken(token,envConfiguration.JWT_SECRET)
        if(!response || response.success===false){
            return res.error("Invalid Token",null,'AM-A-2',401);
        }
        (req as any).user = response?.data;
        next()
    } catch (error) {
        next(error)
    }
}

export default auth;