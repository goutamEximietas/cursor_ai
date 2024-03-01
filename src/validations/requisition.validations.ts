import Joi from "joi";

export const statusSchema = Joi.object({
    status: Joi.string().valid('APPROVED', 'REJECTED').required(),
    message: Joi.string()
  });