import Joi from 'joi';

const allowedMimeTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const candidateSchema = Joi.object({
  name: Joi.string().required(),
  requisitionID: Joi.number().optional(),
  email: Joi.string().email().allow(null),
  phone: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .allow(null)
    .optional(),
  countryCode: Joi.string().allow(null),
  currentLocation: Joi.string().required(),
  permanentLocation: Joi.string().required(),
  skills: Joi.array().items(Joi.string()).required(),
  currentCTC: Joi.number().required(),
  expectedCTC: Joi.number().required(),
  noticePeriod: Joi.number().required(),
  experience: Joi.number().required(),
  resumeFileKey: Joi.object({
    key: Joi.string().required(),
    type: Joi.string()
      .valid(...allowedMimeTypes)
      .required(),
  }).required(),
  source: Joi.string().required(),
  recruiterRemark: Joi.string().optional().allow('', null),
}).or('email', 'phone'); // Allows both to be present as well;
