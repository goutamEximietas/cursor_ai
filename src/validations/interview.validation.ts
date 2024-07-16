import Joi from 'joi';

export const interviewSchema = Joi.object({
  eventId: Joi.string(),
  requisitionID: Joi.required(),
  applicationID: Joi.required(),
  roundNumber: Joi.number(),
  roundName: Joi.string(),
  startTime: Joi.required(),
  endTime: Joi.required(),
  date: Joi.required(),
  interviewLink: Joi.string().allow(null, ''), //To be used when calender integration is completed
  // interviewLink: Joi.required(),
  isVirtualInterview: Joi.boolean(),
  panelists: Joi.array().items(
    Joi.string()
      .email({ tlds: { allow: false } })
      .required(),
  ),
});
