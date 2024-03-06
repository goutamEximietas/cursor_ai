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
  SCREENSELECT: 'SCREENSELECT',
  SCREENREJECT: 'SCREENREJECT',
  OFFERED: 'OFFERED',
  DIDNOTJOIN: 'DIDNOTJOIN',
  JOINED: 'JOINED',
  CANCELLED: 'CANCELLED',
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