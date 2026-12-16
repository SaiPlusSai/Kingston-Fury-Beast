const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { getS3Client } = require('./clients');
const { awsInfrastructure, getAwsClientConfig } = require('../config/aws');
const { AppError } = require('../errors/AppError');
const { HTTP_STATUS } = require('../constants/httpStatus');
const logger = require('../utils/logger');

class S3Service {
  constructor() {
    this.client = getS3Client();
    // The presigner does not have the body that the mobile or web client will upload.
    this.presignClient = new S3Client({
      ...getAwsClientConfig(),
      requestChecksumCalculation: 'WHEN_REQUIRED',
    });
    this.reportBucket = awsInfrastructure.s3.bucketName;
    this.profileBucket = awsInfrastructure.s3.profileBucketName;
  }

  getBucketForPurpose(purpose = 'report') {
    return purpose === 'profile' ? this.profileBucket : this.reportBucket;
  }

  getObjectUrl(key, purpose = 'report') {
    const bucket = this.getBucketForPurpose(purpose);
    if (process.env.HALO_LOCAL === '1') {
      return this.getTemporaryReadUrl(key, purpose);
    }
    return `https://${bucket}.s3.${awsInfrastructure.region}.amazonaws.com/${key}`;
  }

  async getPresignedUploadUrl({ key, contentType, purpose = 'report' }) {
    try {
      const bucket = this.getBucketForPurpose(purpose);
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
      });
      const uploadUrl = await getSignedUrl(this.presignClient, command, {
        expiresIn: awsInfrastructure.s3.presignedUrlExpiresIn,
      });
      const publicUrl = await this.getObjectUrl(key, purpose);
      return { uploadUrl, publicUrl, key, expiresIn: awsInfrastructure.s3.presignedUrlExpiresIn };
    } catch (error) {
      logger.error('S3 presigned URL generation failed', { error: error.message });
      throw new AppError('Failed to generate upload URL', HTTP_STATUS.SERVICE_UNAVAILABLE, 'AWS_SERVICE_ERROR');
    }
  }

  async deleteObject(key) {
    try {
      const bucket = key.startsWith('profiles/') ? this.profileBucket : this.reportBucket;
      await this.client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    } catch (error) {
      logger.warn('S3 delete failed', { key, error: error.message });
    }
  }

  async objectExists(key) {
    try {
      const bucket = key.startsWith('profiles/') ? this.profileBucket : this.reportBucket;
      await this.client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return true;
    } catch {
      return false;
    }
  }

  getTemporaryReadUrl(key, purpose = 'report') {
    const command = new GetObjectCommand({ Bucket: this.getBucketForPurpose(purpose), Key: key });
    return getSignedUrl(this.presignClient, command, { expiresIn: 900 });
  }
}

module.exports = new S3Service();
