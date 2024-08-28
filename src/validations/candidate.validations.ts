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
  currentLocation: Joi.string().allow(null).optional(),
  permanentLocation: Joi.string().allow(null).optional(),
  skills: Joi.array().items(Joi.string()).required(),
  currentCTC: Joi.number().optional().allow(null),
  expectedCTC: Joi.number().optional().allow(null),
  noticePeriod: Joi.number().allow(null).optional(),
  experience: Joi.number().allow(null).optional(),
  resumeFileKey: Joi.object({
    key: Joi.string().required(),
    type: Joi.string()
      .valid(...allowedMimeTypes)
      .required(),
  })
    .required()
    .allow(null),
  source: Joi.string().required(),
  recruiterRemark: Joi.string().optional().allow('', null),
  relevantExperience: Joi.number().allow(null).optional(),
}).or('email', 'phone'); // Allows both to be present as well;

export const orchestrateUpdateSchema = Joi.object({
  willUpdateCurrentApplication: Joi.boolean().required(),
  candidateID: Joi.number().required(),
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  phone: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .allow(null)
    .optional(),
  countryCode: Joi.string().allow(null),
  currentLocation: Joi.string().allow(null).optional(),
  permanentLocation: Joi.string().allow(null).optional(),
  skills: Joi.array().items(Joi.string()).required(),
  currentCTC: Joi.number().optional().allow(null),
  expectedCTC: Joi.number().optional().allow(null),
  noticePeriod: Joi.number().allow(null).optional(),
  experience: Joi.number().allow(null).optional(),
  resumeFileKey: Joi.object({
    key: Joi.string().required(),
    type: Joi.string()
      .valid(...allowedMimeTypes)
      .required(),
  })
    .required()
    .allow(null),
  source: Joi.string().required(),
  recruiterRemark: Joi.string().optional().allow('', null),
  relevantExperience: Joi.number().allow(null).optional(),
});
