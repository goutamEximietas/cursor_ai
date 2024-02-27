import Joi from "joi";

export const feedbackSchema = Joi.object({
    interviewID: Joi.required(),
    roundName: Joi.string().required(),
    questions: Joi.string().required(),
    answers: Joi.string().required(),
    overallRemarks: Joi.string().required(),
    skillScore: Joi.array().items(
        Joi.object({
          skillName: Joi.string().required(),
          score: Joi.number().required(),
        })
      ),
    status: Joi.string().valid('PENDING','APPROVED', 'REJECTED').required()
  });