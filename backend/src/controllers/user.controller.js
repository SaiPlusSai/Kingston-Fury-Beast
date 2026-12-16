const userService = require('../services/user.service');
const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const registerPushToken = asyncHandler(async (req, res) => {
  const result = await userService.registerPushToken(req.user.userId, req.body);
  sendSuccess(res, {
    message: 'Push token registrado exitosamente',
    data: result,
  });
});

const unregisterPushToken = asyncHandler(async (req, res) => {
  const result = await userService.unregisterPushToken(req.user.userId, req.body);
  sendSuccess(res, {
    message: 'Push token desvinculado exitosamente',
    data: result,
  });
});

module.exports = {
  registerPushToken,
  unregisterPushToken,
};

