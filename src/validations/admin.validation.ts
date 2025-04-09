import Joi, { array } from 'joi';

const emailWithDomain = Joi.string()
  .email()
  .regex(/^[a-zA-Z0-9._%+-]+@eximietas\.design$/)
  .required()
  .messages({
    'string.pattern.base':
      'Email must be a valid email with @eximietas.design domain',
  });

const validRoles = [
  'HR_RECRUITER',
  'HIRING_MANAGER',
  'HEAD_HR',
  'PANELIST',
  'FINANCE',
  'BU_OWNER',
  'HR_OPS',
  'REPORT_VIEWER',
  'BU_TA_HEAD',
];
export const newUserSchema = Joi.object({
  email: emailWithDomain,
  name: Joi.string().required(),
  role: Joi.string()
    .valid(...validRoles)
    .required()
    .messages({
      'any.only':
        'Role must be one of [HR_RECRUITER, HIRING_MANAGER, HEAD_HR, PANELIST, FINANCE, BU_OWNER]',
    }),
  isUserValid: Joi.boolean().valid(true).messages({
    'any.only': 'isUserValid must be true',
  }),
  department: Joi.string().allow(''),
});

export const newBusinessUnitSchema = Joi.object({
  businessUnit: Joi.string().required(),
  email: emailWithDomain,
});

export const removeUserSchema = Joi.object({
  email: emailWithDomain,
  replacementEmail: Joi.string()
    .email()
    .regex(/^[a-zA-Z0-9._%+-]+@eximietas\.design$/)
    .optional()
    .messages({
      'string.pattern.base':
        'Email must be a valid email with @eximietas.design domain',
    }),
});

export const updateReporteeSchema = Joi.object({
  managerEmail: emailWithDomain,
  reporteeEmails: Joi.array()
    .items(
      Joi.string()
        .email()
        .regex(/^[a-zA-Z0-9._%+-]+@eximietas\.design$/)
        .optional()
        .messages({
          'string.pattern.base':
            'Email must be a valid email with @eximietas.design domain',
        }),
    )
    .required(),
});
