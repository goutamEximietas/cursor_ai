import { DateOnlyDataType, Op } from 'sequelize';

export interface PhoneAttributes {
  countryCode: string;
  number: number;
}
interface resumeAttributes {
  key: string;
  type: string;
}

export interface conversationalRecruiterRemarkAttributes {
  message: string;
  createdBy: string;
  timeStamp: string;
}
export interface interviewRoundInterface {
  name?: string;
  interviewers?: string[];
}

export interface offerDetailsAttributes {
  name: string;
  designation: string;
  grade: string;
  ctc: any;
  fixedCTC: any;
  variableCTC: any;
  joiningBonus: any;
  joiningBonusClauses: string;
  stocks: string;
  dateOfJoining: DateOnlyDataType;
  manager: string;
  remarks: string;
  buRemarks: string | null;
  taRemarks: string | null;
  joiningLocation: string;
  // status: string;
}

export interface IOfferStatusMessage {
  message: string;
  createdBy: string;
  timeStamp: string;
  currentOfferStatus: number;
}
export interface FilterInterface {
  requisitionID?: number | string;
  noticePeriod?: {
    [Op.lte]: number | string; // Adjust the type according to your noticePeriod type
  };
  experience?: {
    [Op.gte]?: number | string; // Adjust the type according to your minExperience type
    [Op.lte]?: number | string; // Adjust the type according to your maxExperience type
  };
  applicationStatus?: string | any;
  owner?: any;
  isTechnicalHold?: boolean;
  tags?: string[];
}
export interface ApplicationAttributes {
  applicationID: number;
  requisitionID: number;
  interviewRounds: string[];
  additionalInterviewRounds?: string[];
  candidateID: number;
  name: string;
  email: string;
  phone: string | null;
  currentCTC: Number;
  expectedCTC: Number;
  noticePeriod: Number;
  currentLocation?: string;
  preferredLocation?: string;
  skills?: string[];
  experience?: number;
  resumeFileKey: resumeAttributes;
  applicationStatus: string;
  source?: string;
  isInternalSourcing?: boolean;
  dateOfJoining?: DateOnlyDataType;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  recruiterRemark?: string;
  conversationalRecruiterRemark?:
    | conversationalRecruiterRemarkAttributes[]
    | null;
  screenRejectReason?: string | null;
  screenSelectReason?: string | null;
  offerDetails?: offerDetailsAttributes;
  buRejectReason?: string;
  screenedBy?: string;
  countryCode?: string | null;
  relevantExperience?: number;
  referredBy?: string;
  owner?: string;
  movedFrom?: number | null;
  movedTo?: number | null;
  currentCompany?: string | null;
  businessUnit?: string | null;
  vertical?: string | null;
  isTechnicalHold?: boolean;
  offerStatus?: number | null;
  offerStatusMessage?: IOfferStatusMessage[];
  joiningLocation?: string | null;
  previousStatus?: string | null;
  otp?: string | null;
  isQuestionnaireEmailSent?: boolean;
  tags: string[] | null;
  taRejectReason?: string | null;
  degree?: string | null;
  specialization?: string | null;
  phoneHash?: string | null;
  emailHash?: string | null;
}
