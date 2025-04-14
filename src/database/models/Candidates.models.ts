import { DateOnlyDataType } from 'sequelize';
import {
  conversationalRecruiterRemarkAttributes,
  IOfferStatusMessage,
} from './Application.models';

interface resumeAttributes {
  key: string;
  type: string;
}
export interface ICandidates {
  candidateID?: number;
  name?: string;
  email?: string;
  phone?: string | null;
  preferredLocation?: string;
  currentLocation?: string;
  skills?: string[];
  currentCTC?: number;
  expectedCTC?: number;
  noticePeriod?: number;
  experience?: number;
  resumeFileKey?: resumeAttributes | null;
  isCandidateValid?: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  requisitions?: number[];
  candidateStatus?: string;
  currentApplicationStatus?: string;
  source?: string;
  recruiterRemark?: string;
  conversationalRecruiterRemark?:
    | conversationalRecruiterRemarkAttributes[]
    | null;
  dateOfJoining?: DateOnlyDataType;
  countryCode?: string;
  relevantExperience?: number;
  referredBy?: string;
  owner?: string;
  currentCompany?: string | null;
  businessUnit?: string | null;
  vertical?: string | null;
  isTechnicalHold?: boolean;
  offerStatus?: number | null;
  offerStatusMessage?: IOfferStatusMessage[];
  joiningLocation?: string | null;
  currentApplicationID?: number | null;
  tags?: string[] | null;
  degree?: string | null;
  specialization?: string | null;
}
