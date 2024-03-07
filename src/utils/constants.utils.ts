//contants file
export const roles = {
    HR_RECRUITER: "HR_RECRUITER",
    HIRING_MANAGER: "HIRING_MANAGER",
    BU_OWNER:"BU_OWNER",
    FINANCE:"FINANCE",
    HEAD_HR:"HEAD_HR",
    PANELIST:"PANELIST",
  };

export const approvalStatus = {
  PENDING:"PENDING",
  APPROVED:"APPROVED",
  REJECTED:"REJECTED"
}

export const requisitionStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  ACTIVE: 'ACTIVE',
  CLOSED: 'CLOSED',
  REJECTED: 'REJECTED',
  // CANCELLED: 'CANCELLED'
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


export const envMapper: { [key: string]: string } = {
  development: 'dev',
  staging: 'stage',
  production: '', //To be changed later as per production URL
};

export const DOMAIN_NAME = "stovl.co.in";