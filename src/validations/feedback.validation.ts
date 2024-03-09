import Joi from "joi";

export const feedbackSchema = Joi.object({
  interviewID: Joi.required(),
  applicationID: Joi.required(),
  roundName: Joi.string().required(),
  roundNumber: Joi.number(),
  feedback: Joi.required(),
  overallRemarks: Joi.string().required(),
  feedbackStatus: Joi.string()
    .valid('PENDING', 'APPROVED', 'REJECTED')
    .required(),
  createdBy: Joi.string().email(),
});