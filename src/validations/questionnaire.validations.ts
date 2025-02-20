import Joi from 'joi';

export const questionnaireValidations = Joi.object({
  applicationID: Joi.number().required(),
  otp: Joi.string().required(),
  dataObject: Joi.array()
    .items(
      Joi.object({
        question: Joi.string().required(),
        answer: Joi.alternatives()
          .try(Joi.string(), Joi.number(), Joi.boolean())
          .required(),
      }),
    )
    .min(1)
    .required(),
});
