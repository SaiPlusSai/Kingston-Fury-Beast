const Joi = require('joi');

const folio = Joi.string().hex().length(32).lowercase().required();
const cursor = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z#[a-f0-9]{32}$/);

const report = Joi.object({
  requestId: Joi.string().guid({ version: 'uuidv4' }).lowercase().required(),
  relationship: Joi.string().valid('self', 'other', 'undisclosed').required(),
  description: Joi.string().trim().min(10).max(3000).required(),
  municipality: Joi.string().trim().max(100),
  contact: Joi.object({
    channel: Joi.string().valid('phone', 'email').required(),
    destination: Joi.when('channel', {
      is: 'phone',
      then: Joi.string()
        .trim()
        .pattern(/^\+?[0-9][0-9 -]{5,22}[0-9]$/)
        .required(),
      otherwise: Joi.string().trim().email({ tlds: false }).max(254).required(),
    }),
    safeTime: Joi.string().trim().min(3).max(120).required(),
  }).optional(),
  acknowledged: Joi.boolean().valid(true).strict().required(),
});

const transition = Joi.object({
  action: Joi.string().valid('claim', 'release', 'refer', 'close').required(),
  confirmed: Joi.when('action', {
    is: 'refer',
    then: Joi.boolean().valid(true).strict().required(),
    otherwise: Joi.forbidden(),
  }),
});

module.exports = {
  report,
  transition,
  lookup: Joi.object({ folio }),
  page: Joi.object({ cursor }),
};
