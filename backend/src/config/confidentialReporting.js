const { ROLES } = require('../constants/roles');

const reviewerIds = new Set(
  (process.env.CONFIDENTIAL_REPORTS_REVIEWERS || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean),
);
const hours = (process.env.CONFIDENTIAL_REPORTS_HOURS || '').trim();
const retentionDays = Number(process.env.CONFIDENTIAL_REPORTS_RETENTION_DAYS);
const acceptingReports =
  process.env.CONFIDENTIAL_REPORTS_ENABLED === 'true' &&
  reviewerIds.size > 0 &&
  hours.length > 0 &&
  hours.length <= 180 &&
  Number.isInteger(retentionDays) &&
  retentionDays >= 1 &&
  retentionDays <= 365;

const canReview = (user) => user.role === ROLES.ADMIN && reviewerIds.has(user.userId);

module.exports = {
  acceptingReports,
  canReview,
  hours: acceptingReports ? hours : null,
  retentionDays: acceptingReports ? retentionDays : null,
};
