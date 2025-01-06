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
  HR_OPS: 'HR_OPS',
  BU_TA_HEAD: 'BU_TA_HEAD',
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
  SCREENING: 'A1.SCREENING_PENDING',
  SCREEN_HOLD: 'A2.SCREENING_HOLD',
  SCREEN_REJECT: 'A3.SCREEN_REJECT',
  SCREEN_SELECT: 'A4.SCREEN_SELECT',
  TECHNICAL_HOLD: 'C1.TECHNICAL_HOLD',
  OFFER_DISCUSSION: 'E1.OFFER_DISCUSSION',
  OFFERED: 'E2.OFFERED',
  BU_REJECT: 'E3.BU_REJECT',
  OFFER_DECLINED: 'F1.OFFER_DECLINE',
  CANDIDATE_DROP: 'F2.CANDIDATE_DROP',
  ABSCONDED: 'F3.ABSCONDED',
  JOINED: 'G1.JOINED',
  // CANCELLED: 'CANCELLED',
  YTS: 'YTS', //only used as an input for API
  // REJECT: 'REJECT',
  MOVED: 'H1.MOVED',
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
  // DID_NOT_JOIN: 'Did not join',
  JOINED: 'Joined',
  CANCELLED: 'Cancelled',
  OFFER_DECLINED: 'Offer Declined',
  // REJECTED: 'Rejected',
  // REJECT: 'Interview Rejected',
  OFFER_DISCUSSION: 'Offer discussion',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  ABSCONDED: 'Absconded',
  BU_REJECT: 'BU-Rejected',
  CANDIDATE_DROP: 'Candidate Dropped',
};

export const candidateStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
};

export const BU_OFFER_VERIFICATION_SUBJECT =
  'Offer verification for application';
export const UPDATED_OFFER_VERIFICATION_SUBJECT =
  'Updated offer for application';
export const OFFER_APPROVED_SUBJECT = 'New Offer has been approved';
export const ADMIN_USER_EMAIL = 'admin@eximietas.design';

export const MIGRATOR_USER_EMAIL = 'migrators@eximietas.design';

export const HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION = [
  [
    sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail OR "owner" = :userEmail
                  THEN "phone"
                  ELSE NULL
              END
          `),
    'phone',
  ],
  [
    sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail OR "owner" = :userEmail
                  THEN "email"
                  ELSE NULL
              END
          `),
    'email',
  ],
  [
    sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail OR "owner" = :userEmail
                  THEN "resumeFileKey"
                  ELSE NULL
              END
          `),
    'resumeFileKey',
  ],
];

export const BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION = (
  businessUnitsInWhichUserIsAssingnedAsBUTaHead: string[],
) => {
  console.log(businessUnitsInWhichUserIsAssingnedAsBUTaHead);
  return [
    [
      sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail OR "owner" = :userEmail OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[])
                  THEN "phone"
                  ELSE NULL
              END
          `),
      'phone',
    ],
    [
      sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail OR "owner" = :userEmail OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[])
                  THEN "email"
                  ELSE NULL
              END
          `),
      'email',
    ],
    [
      sequelize.literal(`
              CASE
                  WHEN "createdBy" = :userEmail OR "owner" = :userEmail OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[])
                  THEN "resumeFileKey"
                  ELSE NULL
              END
          `),
      'resumeFileKey',
    ],
  ];
};

export const ROUND_REJECT_REGEX = /^B\d+\.L\d+-REJECT$/;
export const ROUND_SELECTED_REGEX = /^B\d+\.L\d+-SELECT$/;
export const ROUND_SCHEDULED_REGEX = /^B\d+\.L\d+-SCHEDULED$/;
export const YTS_REGEX = /^B\d+\.L\d+-YTS$/;

export const REFERRAL_SOURCE = 'Referral';

export const SECTIONS = {
  REQUISITION: 'Requisition',
  CANDIDATE: 'Candidate',
  USER: 'User',
};

export const OFFER_STATUS = {
  GREEN: 1,
  YELLOW: 2,
  RED: 3,
};
