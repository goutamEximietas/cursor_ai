import Joi from "joi";

export const interviewSchema = Joi.object({
    requisitionID: Joi.required(),
    applicationID: Joi.required(),
    roundNumber: Joi.number(),
    roundName: Joi.string(),
    startTime: Joi.required(),
    endTime: Joi.required(),
    date:Joi.required(),
    interviewLink: Joi.string().required(),
    pannelist: Joi.string().email().required(),
  });

