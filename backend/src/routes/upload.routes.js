const express = require('express');
const uploadController = require('../controllers/upload.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const { presignedUrlSchema } = require('../validators/upload.validator');
const { awsInfrastructure } = require('../config/aws');
const multer = require('multer');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(awsInfrastructure.s3.maxSizeMb, awsInfrastructure.s3.profileMaxSizeMb) * 1024 * 1024,
    files: 1,
    fields: 2,
  },
});

const router = express.Router();

router.use(authenticate);

router.post('/presigned-url', validate(presignedUrlSchema), uploadController.getPresignedUrl);
router.post('/direct', upload.single('file'), uploadController.uploadDirect);
router.get('/metadata/:key(*)', uploadController.getUploadMetadata);

module.exports = router;
