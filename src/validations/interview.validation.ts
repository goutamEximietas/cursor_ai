import Joi from "joi";

export const interviewSchema = Joi.object({
    requisitionID: Joi.required(),
    applicationID: Joi.required(),
    roundNumber: Joi.number().required(),
    roundName: Joi.string().required(),
    interviewTimeStamp: Joi.number().required(),
    interviewLink: Joi.string().required(),
    pannelist: Joi.string().email().required(),
  });

