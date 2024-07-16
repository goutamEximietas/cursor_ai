import Joi from 'joi';

const allowedStatus = ['OFFERED', 'JOINED'];

export const applicationUpdateSchema = Joi.object({
  dateOfJoining: Joi.date().iso().required(),
  applicationID: Joi.number().required(),
  status: Joi.string()
    .valid(...allowedStatus)
    .required(),
});
