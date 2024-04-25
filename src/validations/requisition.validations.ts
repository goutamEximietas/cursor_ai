import Joi from "joi";

export const statusSchema = Joi.object({
  status: Joi.string().valid('APPROVED', 'REJECTED').required(),
  message: Joi.string().when('status', {
      is: 'REJECTED',
      then: Joi.string().required(),
      otherwise: Joi.string().allow('') 
    })
  });


//   export const headHRApprovalSchema = Joi.object({
//     status: Joi.string().valid('APPROVED', 'REJECTED').required(),
//     message: Joi.string().when('status', {
//         is: 'REJECTED',
//         then: Joi.string().required(),
//         otherwise: Joi.string().allow('').optional()
//     }),
//     hrRecruiters: Joi.array().when('status', {
//         is: 'APPROVED',
//         then: Joi.array().min(1).required(),
//         otherwise: Joi.array().items(Joi.any()).optional() 
//     })
// });

export const headHRApprovalSchema = Joi.object({
  status: Joi.string().valid('APPROVED', 'REJECTED').required(),
  message: Joi.string().when('status', {
      is: 'REJECTED',
      then: Joi.string().required(),
      otherwise: Joi.string().allow('').optional()
  }),
  hrRecruiters: Joi.array().when('status', {
      is: 'APPROVED',
      then: Joi.array().items(Joi.string().email().required()).min(1).required(),
      otherwise: Joi.array().items(Joi.string().email()).optional()
  })
});
