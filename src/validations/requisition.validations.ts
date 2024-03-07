import Joi from "joi";

export const statusSchema = Joi.object({
  status: Joi.string().valid('APPROVED', 'REJECTED').required(),
  message: Joi.string().when('status', {
      is: 'REJECTED',
      then: Joi.string().required(),
      otherwise: Joi.string().allow('') 
    })
  });