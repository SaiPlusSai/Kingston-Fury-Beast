const Joi = require('joi');

const EXPO_PUSH_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

const registerPushTokenSchema = Joi.object({
  pushToken: Joi.string().trim().pattern(EXPO_PUSH_TOKEN_REGEX).max(300).required(),
  platform: Joi.string().valid('android', 'ios').required(),
  deviceId: Joi.string().trim().min(1).max(200).optional(),
});

const unregisterPushTokenSchema = Joi.object({
  pushToken: Joi.string().trim().pattern(EXPO_PUSH_TOKEN_REGEX).max(300).optional(),
  deviceId: Joi.string().trim().min(1).max(200).optional(),
}).or('pushToken', 'deviceId');

module.exports = {
  EXPO_PUSH_TOKEN_REGEX,
  registerPushTokenSchema,
  unregisterPushTokenSchema,
};

