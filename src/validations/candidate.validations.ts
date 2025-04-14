import Joi from 'joi';
import { REFERRAL_SOURCE } from '../utils/constants.utils';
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
    .pattern(/^\d{4,15}$/) // Ensures phone number contains only digits (4-15 digits as per E.164)
    .allow(null)
    .optional(),
  countryCode: Joi.string()
    .pattern(/^\+?[1-9]\d{0,3}$/)
    .allow('')
    .optional(),
  currentLocation: Joi.string().allow(null).optional(),
  preferredLocation: Joi.string().allow(null).optional(),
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
  currentCompany: Joi.string().required().allow(null),
  referredBy: Joi.string()
    .optional()
    .allow(null)
    .when('source', {
      is: REFERRAL_SOURCE,
      then: Joi.string().required(),
      otherwise: Joi.string().allow(null),
    }),
  tags: Joi.array()
    .items(Joi.string())
    .optional()
    .default([])
    .allow(Joi.array().length(0)),
  degree: Joi.string().required().allow(null),
  specialization: Joi.string().required().allow(null),
}).or('email', 'phone'); // Allows both to be present as well;

export const orchestrateUpdateSchema = Joi.object({
  willUpdateCurrentApplication: Joi.boolean().required(),
  candidateID: Joi.number().required(),
  name: Joi.string().required(),
  email: Joi.string().email().allow(null),
  phone: Joi.string()
    .pattern(/^\d{4,15}$/) // Ensures phone number contains only digits (4-15 digits as per E.164)
    .allow(null)
    .optional(),
  countryCode: Joi.string()
    .pattern(/^\+?[1-9]\d{0,3}$/)
    .allow('')
    .optional(),
  currentLocation: Joi.string().allow(null).optional(),
  preferredLocation: Joi.string().allow(null).optional(),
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
  currentCompany: Joi.string().optional().allow(null),
  referredBy: Joi.string()
    .optional()
    .allow(null)
    .when('source', {
      is: REFERRAL_SOURCE,
      then: Joi.string().allow(null),
      otherwise: Joi.string().allow(null),
    }),
  tags: Joi.array()
    .items(Joi.string())
    .optional()
    .default([])
    .allow(Joi.array().length(0)),
  degree: Joi.string().required().allow(null),
  specialization: Joi.string().required().allow(null),
});
