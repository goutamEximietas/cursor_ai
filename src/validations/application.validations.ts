import Joi from 'joi';
import { applicationStatus } from '../utils/constants.utils';

// const allowedStatus = ['OFFERED', 'JOINED'];

export const applicationUpdateSchema = Joi.object({
  dateOfJoining: Joi.date().iso().required(),
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.JOINED).required(),
  joiningLocation: Joi.string().required(),
});
export const applicationScreenSelectSchema = Joi.object({
  screenSelectReason: Joi.string().optional().allow(null),
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.SCREEN_SELECT).required(),
});
export const taRejectSchema = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.TA_OFFER_REJECTED).required(),
  taRejectReason: Joi.string().required(),
});
export const taSelectSchema = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.TA_OFFER_APPROVED).required(),
  taRemarks: Joi.string().required().allow(null),
});

export const buRejectSchema = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.BU_REJECT).required(),
  buRejectReason: Joi.string().required(),
});
export const buOfferedSchema = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.OFFERED).required(),
  buRemarks: Joi.string().required().allow(null),
});

export const applicationUpdateSchemaForScreenReject = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.SCREEN_REJECT).required(),
  screenRejectReason: Joi.string().required(),
});
export const applicationUpdateSchemaForAbscondState = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.ABSCONDED).required(),
  abscondReason: Joi.string().required(),
});

export const applicationOfferDiscussionSchema = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid(applicationStatus.OFFER_DISCUSSION).required(),
  name: Joi.string().required(),
  designation: Joi.string().required(),
  grade: Joi.string().required(),
  ctc: Joi.number().required(),
  fixedCTC: Joi.number().required(),
  variableCTC: Joi.number().required(),
  joiningBonus: Joi.number().required(),
  joiningBonusClauses: Joi.string().required(),
  stocks: Joi.string().required(),
  dateOfJoining: Joi.date().iso().required(),
  manager: Joi.string().email().required(),
  rejectReason: Joi.string(),
  remarks: Joi.string().required().allow(null),
  joiningLocation: Joi.string().required(),
});

export const applicationMoveSchema = Joi.object({
  applicationID: Joi.number().required(),
  requisitionID: Joi.number().required(),
});
export const updateDateOfJoiningSchema = Joi.object({
  applicationID: Joi.number().required(),
  dateOfJoining: Joi.date().iso().required(),
});

export const applicationOfferUpdateSchema = Joi.object({
  applicationID: Joi.number().required(),
  name: Joi.string().required(),
  designation: Joi.string().required(),
  grade: Joi.string().required(),
  ctc: Joi.number().required(),
  fixedCTC: Joi.number().required(),
  variableCTC: Joi.number().required(),
  joiningBonus: Joi.number().required(),
  joiningBonusClauses: Joi.string().required(),
  stocks: Joi.string().required(),
  dateOfJoining: Joi.date().iso().required(),
  manager: Joi.string().email().required(),
  remarks: Joi.string().required().allow(null),
  joiningLocation: Joi.string().required(),
});

export const offerStatusUpdateSchema = Joi.object({
  applicationID: Joi.number().required(),
  offerStatus: Joi.number().valid(1, 2, 3).required(),
  message: Joi.string().required(),
});
