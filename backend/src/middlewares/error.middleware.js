const { AppError } = require('../errors/AppError');
const { sendError } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const { env } = require('../config/env');

const notFoundHandler = (req, res) => {
  return sendError(res, {
    message: res.locals.confidential
      ? 'Ruta no disponible'
      : `Route ${req.method} ${req.originalUrl} not found`,
    statusCode: 404,
  });
};

const errorHandler = (err, req, res, _next) => {
  if (res.locals.confidential) {
    if (err instanceof AppError && err.statusCode < 500) {
      return sendError(res, {
        message: err.message,
        statusCode: err.statusCode,
      });
    }
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return sendError(res, { message: 'Solicitud inválida', statusCode: err.status });
    }
    if (!(err instanceof AppError)) {
      logger.error('Confidential report request failed', {
        requestId: req.requestId,
        errorType: err.name,
      });
    }
    return sendError(res, { message: 'Servicio temporalmente no disponible', statusCode: 503 });
  }

  if (err instanceof AppError) {
    return sendError(res, {
      message: err.message,
      errors: err.errors,
      statusCode: err.statusCode,
    });
  }

  if (err.name === 'MulterError') {
    return sendError(res, {
      message: err.message,
      statusCode: 400,
    });
  }

  logger.error('Unhandled error', {
    message: err.message,
    stack: env.isDevelopment ? err.stack : undefined,
    path: req.originalUrl,
  });

  return sendError(res, {
    message: env.isProduction ? 'Internal server error' : err.message,
    statusCode: 500,
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
