const { v4: uuidv4 } = require('uuid');

const requestId = (req, res, next) => {
  const suppliedId = req.headers['x-request-id'];
  req.requestId =
    typeof suppliedId === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(suppliedId)
      ? suppliedId
      : uuidv4();
  res.setHeader('X-Request-Id', req.requestId);
  next();
};

module.exports = requestId;
