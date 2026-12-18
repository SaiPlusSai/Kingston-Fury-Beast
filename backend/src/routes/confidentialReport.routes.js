const express = require('express');
const { ROLES } = require('../constants/roles');
const { ForbiddenError } = require('../errors/AppError');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/authorize.middleware');
const validate = require('../middlewares/validate.middleware');
const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const config = require('../config/confidentialReporting');
const service = require('../services/confidentialReport.service');
const schemas = require('../validators/confidentialReport.validator');

const router = express.Router();

router.get('/settings', (_req, res) =>
  sendSuccess(res, {
    data: {
      acceptingReports: config.acceptingReports,
      hours: config.hours,
      retentionDays: config.retentionDays,
    },
  }),
);
router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.CITIZEN),
  validate(schemas.report),
  asyncHandler(async (req, res) => {
    const data = await service.create(req.body, req.user.userId);
    return sendSuccess(res, { data, statusCode: 201 });
  }),
);
router.post(
  '/status',
  authorize(ROLES.CITIZEN),
  validate(schemas.lookup),
  asyncHandler(async (req, res) => {
    const data = await service.status(req.body.folio, req.user.userId);
    return sendSuccess(res, { data });
  }),
);
router.get('/reviewer', (req, res) =>
  sendSuccess(res, { data: { canReview: config.canReview(req.user) } }),
);
router.use('/cases', (req, _res, next) => {
  return config.canReview(req.user) ? next() : next(new ForbiddenError('Acceso restringido'));
});
router.get(
  '/cases',
  validate(schemas.page, 'query'),
  asyncHandler(async (req, res) => {
    const data = await service.list(req.query.cursor, req.user.userId);
    return sendSuccess(res, { data });
  }),
);
router.get(
  '/cases/:folio',
  validate(schemas.lookup, 'params'),
  asyncHandler(async (req, res) => {
    const data = await service.detail(req.params.folio, req.user.userId);
    return sendSuccess(res, { data });
  }),
);
router.patch(
  '/cases/:folio/review',
  validate(schemas.lookup, 'params'),
  validate(schemas.review),
  asyncHandler(async (req, res) => {
    const data = await service.saveReview(req.params.folio, req.body, req.user.userId);
    return sendSuccess(res, { data });
  }),
);
router.patch(
  '/cases/:folio',
  validate(schemas.lookup, 'params'),
  validate(schemas.transition),
  asyncHandler(async (req, res) => {
    const data = await service.transition(req.params.folio, req.body.action, req.user.userId);
    return sendSuccess(res, { data });
  }),
);

module.exports = router;
