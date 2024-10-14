import * as Joi from 'joi';
const allowedMimeTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const requisitionSchema = Joi.object({
  //validating the request fields of the requisition schema
  jobDescriptionFileKey: Joi.object({
    key: Joi.string().required(),
    type: Joi.string()
      .valid(...allowedMimeTypes)
      .required(),
  })
    .required()
    .allow(null),
  hiringManager: Joi.string()
    .email({ tlds: { allow: false } })
    .optional(),
  band: Joi.string().required(),
  grade: Joi.string().required(),
  title: Joi.string().allow(null, ''),
  skills: Joi.array().items(Joi.string()),
  businessUnit: Joi.string().required(),
  minExperience: Joi.number().required(),
  maxExperience: Joi.number().required(),
  requisitionStory: Joi.string().optional().default(null).allow(''),
  panelists: Joi.array().items(
    Joi.string()
      .email({ tlds: { allow: false } })
      .required(),
  ),
  interviewRounds: Joi.array().items(Joi.string()),
  location: Joi.array().items(Joi.string()),
  designation: Joi.string().required(),
  client: Joi.string().required(),
  project: Joi.string().required(),
  isScreeningRequired: Joi.boolean().required(),
  tags: Joi.array()
    .items(Joi.string())
    .optional()
    .default(null)
    .allow(null, Joi.array().length(0)),
  totalToJoin: Joi.number().required(),
  priority: Joi.number().required().min(0).max(3),
  screeners: Joi.array()
    .items(Joi.string().email({ tlds: { allow: false } }))
    .when('isScreeningRequired', {
      is: true,
      then: Joi.array().min(1).required(),
      otherwise: Joi.array().min(0).max(0).default([]),
    }),
  vertical: Joi.string().required(),
});
export const requisitionSchemaUpdate = Joi.object({
  //validating the request fields of the requisition schema
  jobDescriptionFileKey: Joi.object({
    key: Joi.string().required(),
    type: Joi.string()
      .valid(...allowedMimeTypes)
      .required(),
  })
    .required()
    .allow(null),
  hiringManager: Joi.string()
    .email({ tlds: { allow: false } })
    .optional(),
  band: Joi.string().required(),
  requisitionID: Joi.number().required(),
  grade: Joi.string().required(),
  title: Joi.string().allow(null, ''),
  skills: Joi.array().items(Joi.string()),
  businessUnit: Joi.string().required(),
  minExperience: Joi.number().required(),
  maxExperience: Joi.number().required(),
  requisitionStory: Joi.string().optional().default(null).allow(''),
  panelists: Joi.array().items(
    Joi.string()
      .email({ tlds: { allow: false } })
      .required(),
  ),
  interviewRounds: Joi.array().items(Joi.string()),
  location: Joi.array().items(Joi.string()),
  designation: Joi.string().required(),
  client: Joi.string().required(),
  project: Joi.string().required(),
  isScreeningRequired: Joi.boolean().required(),
  tags: Joi.array()
    .items(Joi.string())
    .required()
    .default(null)
    .allow(null, Joi.array().length(0)),
  totalToJoin: Joi.number().required().min(1),
  priority: Joi.number().required().min(0).max(3),
  screeners: Joi.array()
    .items(Joi.string().email({ tlds: { allow: false } }))
    .when('isScreeningRequired', {
      is: true,
      then: Joi.array().min(0).optional(),
      otherwise: Joi.array().default([]),
    }),
  vertical: Joi.string().required(),
});

export const requisitionUpdateAllSchema = Joi.object({
  //validating the request fields of the requisition schema
  jobDescriptionFileKey: Joi.object({
    key: Joi.string().required(),
    type: Joi.string()
      .valid(...allowedMimeTypes)
      .required(),
  })
    .required()
    .allow(null),
  hiringManager: Joi.string()
    .email({ tlds: { allow: false } })
    .optional(),
  band: Joi.string().required(),
  grade: Joi.string().required(),
  title: Joi.string().allow(null, ''),
  skills: Joi.array().items(Joi.string()),
  businessUnit: Joi.string().required(),
  minExperience: Joi.number().required(),
  maxExperience: Joi.number().required(),
  requisitionStory: Joi.string().optional().default(null).allow(''),
  panelists: Joi.array().items(
    Joi.string()
      .email({ tlds: { allow: false } })
      .required(),
  ),
  interviewRounds: Joi.array().items(Joi.string()),
  location: Joi.array().items(Joi.string()),
  designation: Joi.string().required(),
  client: Joi.string().required(),
  project: Joi.string().required(),
  isScreeningRequired: Joi.boolean().required(),
  tags: Joi.array()
    .items(Joi.string())
    .required()
    .default(null)
    .allow(null, Joi.array().length(0)),
  totalToJoin: Joi.number().required().min(1),
  priority: Joi.number().required().min(0).max(3),
  hrRecruiters: Joi.array().items(Joi.string()).allow(null),
  screeners: Joi.array()
    .items(Joi.string().email({ tlds: { allow: false } }))
    .when('isScreeningRequired', {
      is: true,
      then: Joi.array().min(0).optional(),
      otherwise: Joi.array().default([]),
    }),
  vertical: Joi.string().required(),
});
export const updateRequisitionSchema = Joi.object({
  //validating the request fields of the requisition schema
  skills: Joi.array().items(Joi.string()).required(),
  panelists: Joi.array().items(Joi.string()).required(),
  interviewRounds: Joi.array().items(Joi.string()).required(),
});

export const emailSchema = Joi.object({
  hrRecruiters: Joi.array().items(
    Joi.string()
      .email({ tlds: { allow: false } })
      .required(),
  ),
});

export const closeSchema = Joi.object({
  reason: Joi.string().required(),
});

export const requisitionCloseReasonSchema = Joi.object({
  terminationReason: Joi.string().required(),
});
