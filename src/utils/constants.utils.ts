import { envConfiguration } from '../configs/env.config';
const db = require('../../models/index.js');
const sequelize = db.sequelize;

//constants file
require('dotenv').config();
export const roles = {
  HR_RECRUITER: 'HR_RECRUITER',
  HIRING_MANAGER: 'HIRING_MANAGER',
  BU_OWNER: 'BU_OWNER',
  FINANCE: 'FINANCE',
  HEAD_HR: 'HEAD_HR',
  PANELIST: 'PANELIST',
  ADMIN: 'ADMIN',
};

export const approvalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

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
  OFFER_DISCUSSION: 'OFFER_DISCUSSION',
  ABSCONDED: 'ABSCONDED',
  BU_REJECT: 'BU_REJECT',
  SCREEN_HOLD: 'A2.SCREEN_HOLD',
};
export const feedbackStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const clientStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

export const envMapper: { [key: string]: string } = {
  development: 'dev',
  staging: 'stage',
  production: 'xceedhire',
  local: '',
};
const getDomainAndRoutePrefix = () => {
  return `https://${envConfiguration.DOMAIN_PREFIX}.${envConfiguration.DOMAIN_NAME}${envConfiguration.PREFIX_ROUTE}`;
};

export const successRedirectURLForCallback: { [key: string]: string } = {
  development: `${getDomainAndRoutePrefix()}/user/authentication`,
  staging: `${getDomainAndRoutePrefix()}/user/authentication`,
  production:
    'https://xceedhireprod.eximietasdesign.online/user/authentication',
  local: 'http://localhost:5000/user/authenticate',
};

export const callbackURL: { [key: string]: string } = {
  development: `${getDomainAndRoutePrefix()}/auth/google/callback`,
  staging: `${getDomainAndRoutePrefix()}/auth/google/callback`,
  production:
    'https://xceedhireprod.eximietasdesign.online/auth/google/callback',
  local: 'http://localhost:5000/auth/google/callback',
};

export const PROD_FRONTEND_URL = 'xceedhire.eximietasdesign.online';
export const DEV_FRONTEND_URL = 'dev.stovl.co.in';
export const STAGE_FRONTEND_URL = 'stage.stovl.co.in';

export const frontendURL: { [key: string]: string } = {
  development: DEV_FRONTEND_URL,
  staging: STAGE_FRONTEND_URL,
  production: PROD_FRONTEND_URL,
};

export const DOMAIN_NAME = envConfiguration.DOMAIN_NAME;

export const STATUS_VIEW: Record<string, string> = {
  SCREENING: 'Screening in progress',
  SCREEN_SELECT: 'Screening Selected',
  SCREEN_REJECT: 'Screening Rejected',
  OFFERED: 'Offered',
  DID_NOT_JOIN: 'Did not join',
  JOINED: 'Joined',
  CANCELLED: 'Cancelled',
  OFFER_DECLINED: 'Offer Declined',
  REJECTED: 'Rejected',
  REJECT: 'Interview Rejected',
  OFFER_DISCUSSION: 'Offer discussion',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  ABSCONDED: 'Absconded',
  BU_REJECT: 'BU-Rejected',
};

export const candidateStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
};

export const BU_OFFER_VERIFICATION_SUBJECT =
  'Offer verification for application';

export const OFFER_APPROVED_SUBJECT = 'New Offer has been approved';
export const ADMIN_USER_EMAIL = 'admin@eximietas.design';

export const MIGRATOR_USER_EMAIL = 'migrators@eximietas.design';

export const HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION = [
  [
    sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail
                  THEN "phone"
                  ELSE NULL
              END
          `),
    'phone',
  ],
  [
    sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail
                  THEN "email"
                  ELSE NULL
              END
          `),
    'email',
  ],
  [
    sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail
                  THEN "resumeFileKey"
                  ELSE NULL
              END
          `),
    'resumeFileKey',
  ],
];
