import Joi from 'joi';

export const skillSchema = Joi.object({
  skills: Joi.array().items(Joi.string()).min(1).required(),
});
