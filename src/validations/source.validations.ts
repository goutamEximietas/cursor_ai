import Joi from 'joi';

export const sourceSchema = Joi.object({
  source: Joi.string().required(),
});
