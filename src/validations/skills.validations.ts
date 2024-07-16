import Joi from 'joi';

export const skillSchema = Joi.object({
  skill: Joi.string().required(),
  aliases: Joi.array().items(Joi.string()).optional(),
});
