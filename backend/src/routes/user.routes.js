const express = require('express');
const userController = require('../controllers/user.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const {
  registerPushTokenSchema,
  unregisterPushTokenSchema,
} = require('../validators/user.validator');

const router = express.Router();

router.use(authenticate);

router.post('/push-token', validate(registerPushTokenSchema), userController.registerPushToken);
router.delete('/push-token', validate(unregisterPushTokenSchema), userController.unregisterPushToken);

module.exports = router;

