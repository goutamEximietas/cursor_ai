import Joi from 'joi';

const allowedStatus = ['OFFERED', 'JOINED'];

export const applicationUpdateSchema = Joi.object({
  dateOfJoining: Joi.date().iso().required(),
  applicationID: Joi.number().required(),
  status: Joi.string()
    .valid(...allowedStatus)
    .required(),
});

export const applicationUpdateSchemaForScreenReject = Joi.object({
  applicationID: Joi.number().required(),
  status: Joi.string().valid('SCREEN_REJECT').required(),
  screenRejectReason: Joi.string().required(),
});
