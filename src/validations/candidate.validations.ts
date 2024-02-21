// validationSchemas.ts
import Joi from 'joi';


export const candidateSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  phone: Joi.string()
    .pattern(/^[0-9]{10}$/) // 10-digit numeric phone numbers
    .required(),
  currentCTC: Joi.number().required(),
  expectedCTC: Joi.number().required(),
  noticePeriod: Joi.number().required(),
});

