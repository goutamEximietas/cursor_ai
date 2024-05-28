import { envConfiguration } from "../configs/env.config";

//constants file
require('dotenv').config();
export const roles = {
  HR_RECRUITER: "HR_RECRUITER",
  HIRING_MANAGER: "HIRING_MANAGER",
  BU_OWNER: "BU_OWNER",
  FINANCE: "FINANCE",
  HEAD_HR: "HEAD_HR",
  PANELIST: "PANELIST",
};

export const approvalStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED"
}

export const requisitionStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  ACTIVE: 'ACTIVE',
  CLOSED: 'CLOSED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
};


export const applicationStatus = {
  SCREENING: 'SCREENING',
  SCREEN_SELECT: 'SCREEN_SELECT',
  SCREEN_REJECT: 'SCREEN_REJECT',
  OFFERED: 'OFFERED',
  DID_NOT_JOIN: 'DID_NOT_JOIN',
  JOINED: 'JOINED',
  CANCELLED: 'CANCELLED',
  OFFER_DECLINED: 'OFFER_DECLINED',
  REJECT: 'REJECT',
  OFFER_DISCUSSION: 'OFFER_DISCUSSION'
};

export const feedbackStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
}

export const clientStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE"
}

export const envMapper: { [key: string]: string } = {
  development: 'dev',
  staging: 'stage',
  production: 'xceedhire', //To be changed later as per production URL
};

export const successRedirectURLForCallback: { [key: string]: string } = {
<<<<<<< HEAD
  development: `https://bifrost.stovl.co.in${envConfiguration.PREFIX_ROUTE}/user/authentication`,
=======
  development: `https://bifrost.stovl.co.in${envConfiguration.PREFIX_ROUTE}/user/authentication}`,
>>>>>>> 33f5769 (fix: fix update route for success redirection from google login (#150))
  staging: `https://bifrost.stovl.co.in${envConfiguration.PREFIX_ROUTE}/user/authentication`,
  production: "https://xceedhireprod.eximietasdesign.online/user/authentication"
};

export const callbackURL: { [key: string]: string } = {
  development: `https://bifrost.stovl.co.in${envConfiguration.PREFIX_ROUTE}/auth/google/callback`,
  staging: `https://bifrost.stovl.co.in${envConfiguration.PREFIX_ROUTE}/auth/google/callback`,
  production: "/auth/google/callback"
}

export const PROD_FRONTEND_URL = 'xceedhire.eximietasdesign.online';
export const DEV_FRONTEND_URL = 'dev.stovl.co.in';
export const STAGE_FRONTEND_URL = 'stage.stovl.co.in';

export const frontendURL: { [key: string]: string } = {
  development: DEV_FRONTEND_URL,
  staging: STAGE_FRONTEND_URL,
  production: PROD_FRONTEND_URL,
}

export const DOMAIN_NAME = process?.env?.DOMAIN_NAME ?? "stovl.co.in";

export const STATUS_VIEW: Record<string, string> = {
  SCREENING: "Screening in progress",
  SCREEN_SELECT: "Screening Selected",
  SCREEN_REJECT: "Screening Rejected",
  OFFERED: "Offered",
  DID_NOT_JOIN: "Did not join",
  JOINED: "Joined",
  CANCELLED: "Cancelled",
  OFFER_DECLINED: "Offer Declined",
  REJECTED: "Rejected",
  REJECT: "Interview Rejected",
  OFFER_DISCUSSION: "Offer discussion",
  PENDING: 'Pending',
  APPROVED: 'Approved',
};

export const candidateStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE'
}
