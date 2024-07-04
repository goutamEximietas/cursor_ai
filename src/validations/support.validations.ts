import Joi from 'joi';

const allowedImageMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/bmp',
  'image/webp',
  'image/tiff',
  'image/svg+xml',
];

export const supportSchema = Joi.object({
  //validating the request fields of the requisition schema
  supportFileKey: Joi.array()
    .items(
      Joi.object({
        key: Joi.string().required(),
        type: Joi.string()
          .valid(...allowedImageMimeTypes)
          .required(),
        fileName: Joi.string().required(),
      }),
    )
    .required(),
  message: Joi.string().required(),
});
