import * as Joi from 'joi';


export const requisitionSchema = Joi.object({ //validating the request fields of the requisition schema
    jobDescription: Joi.string().required(),
    band: Joi.string().required(),
    grade: Joi.string().required(),
    title: Joi.string().required(),
    skills: Joi.array().items(Joi.string()),
    businessUnit: Joi.string().required(),
    minExperience:Joi.number().required(),
    maxExperience:Joi.number().required(),
    panelists: Joi.array().items(Joi.string()),
    interviewRounds: Joi.array().items(Joi.string()),
    location: Joi.string().required(),
  });

  export const updateRequisitionSchema = Joi.object({ //validating the request fields of the requisition schema
    skills: Joi.array().items(Joi.string()).required(),
    panelists: Joi.array().items(Joi.string()).required(),
    interviewRounds: Joi.array().items(Joi.string()).required(),
  });

export const emailSchema = Joi.object({
  hrRecruiter: Joi.string().email().required(),
  })
