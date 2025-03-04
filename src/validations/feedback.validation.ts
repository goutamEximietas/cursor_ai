import Joi from 'joi';

export const feedbackSchema = Joi.object({
  interviewID: Joi.required(),
  applicationID: Joi.required(),
  roundName: Joi.string().required(),
  roundNumber: Joi.number(),
  feedbacks: Joi.array()
    .items(
      Joi.object({
        question: Joi.string().required(),
        answer: Joi.string().required(),
      }),
    )
    .min(1)
    .required(),
  skillScores: Joi.object().pattern(Joi.string(), Joi.number()).required(),
  overallRemarks: Joi.string().required(),
  feedbackStatus: Joi.string()
    .valid('PENDING', 'APPROVED', 'REJECTED')
    .required(),
});
