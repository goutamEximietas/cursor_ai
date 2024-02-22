import * as Joi from 'joi';


const requisitionSchema = Joi.object({ //validating the request fields of the requisition schema
    jobDescription: Joi.string().required(),
    band: Joi.string().required(),
    grade: Joi.string().required(),
    title: Joi.string().required(),
    skills: Joi.array().items(Joi.string()).required(),
    businessUnit: Joi.string().required(),
    panelists: Joi.array().items(Joi.string()).required(),
    interviewRounds: Joi.array().items(
      Joi.object({
        name: Joi.string().required(),
        interviewers: Joi.array().items(Joi.string()).required(),
      })
    ),
    location: Joi.string().required(),
  });

export {requisitionSchema};