const Joi = require('joi');

const folio = Joi.string().hex().length(32).lowercase().required();
const cursor = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z#[a-f0-9]{32}$/);

const report = Joi.object({
  requestId: Joi.string().guid({ version: 'uuidv4' }).lowercase().required(),
  title: Joi.string()
    .trim()
    .min(5)
    .max(120)
    .pattern(/^[^\r\n]+$/)
    .required(),
  category: Joi.string()
    .valid('physical', 'psychological', 'sexual', 'economic', 'other', 'unspecified')
    .required(),
  description: Joi.string().trim().min(10).max(3000).required(),
  relationship: Joi.string().valid('self', 'other', 'undisclosed').required(),
  reference: Joi.string().trim().max(160).allow('').optional(),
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
  location: Joi.object({
    latitude: Joi.number().min(-90).max(90).strict().required(),
    longitude: Joi.number().min(-180).max(180).strict().required(),
    source: Joi.string().valid('device', 'map').required(),
    accuracy: Joi.when('source', {
      is: 'device',
      then: Joi.number().positive().strict().required(),
      otherwise: Joi.forbidden(),
    }),
  }).required(),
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

const review = Joi.object({
  revision: Joi.number().integer().positive().strict().required(),
  priority: Joi.string().valid('urgent', 'high', 'normal').required(),
  nextAction: Joi.string().trim().min(3).max(300).required(),
  followUpDate: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .custom((value, helpers) => {
      if (value === '') return value;
      const date = new Date(value + 'T12:00:00Z');
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
        ? value
        : helpers.error('any.invalid');
    })
    .allow('')
    .optional(),
  note: Joi.string().trim().max(1500).allow('').optional(),
});

module.exports = {
  report,
  transition,
  review,
  lookup: Joi.object({ folio }),
  page: Joi.object({ cursor }),
};
