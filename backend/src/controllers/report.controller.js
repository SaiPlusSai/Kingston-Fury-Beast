const reportService = require('../services/report.service');
const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { notifyUserReportStatus } = require('../services/pushNotification.service');

const createReport = asyncHandler(async (req, res) => {
  const report = await reportService.createReport(req.user.userId, req.body);
  sendSuccess(res, { message: 'Report created', data: report, statusCode: 201 });
});

const listReports = asyncHandler(async (req, res) => {
  const result = await reportService.listReports(req.query, req.user);
  sendSuccess(res, { message: 'Reports retrieved', data: result });
});

const getReport = asyncHandler(async (req, res) => {
  const report = req.query.includeHistory === 'true'
    ? await reportService.getReportDetail(req.params.id, req.user)
    : await reportService.getReportById(req.params.id, req.user);
  sendSuccess(res, { message: 'Report retrieved', data: report });
});

const getPublicReport = asyncHandler(async (req, res) => {
  const report = await reportService.getPublicReportById(req.params.id);
  sendSuccess(res, { message: 'Report retrieved', data: report });
});

const updateStatus = asyncHandler(async (req, res) => {
  const report = await reportService.updateStatus(
    req.params.id,
    req.body.status,
    req.user,
    req.body.notes,
  );
  // BUILD-06: Emit proactive WebSocket notification to report author
  if (report && report.userId) {
    notifyUserReportStatus(report.userId, report).catch(err =>
      console.warn('Background push notification error:', err.message)
    );
  }
  sendSuccess(res, { message: 'Report status updated', data: report });
});

const resolveReport = asyncHandler(async (req, res) => {
  const report = await reportService.resolveReport(req.params.id, req.user);
  if (report && report.userId) {
    notifyUserReportStatus(report.userId, report).catch(err =>
      console.warn('Background push notification error:', err.message)
    );
  }
  sendSuccess(res, { message: 'Report resolved', data: report });
});

const voteReport = asyncHandler(async (req, res) => {
  const report = await reportService.voteReport(req.params.id, req.body.voteType, req.user);
  sendSuccess(res, { message: 'Vote registered', data: report });
});

const deleteReport = asyncHandler(async (req, res) => {
  await reportService.deleteReport(req.params.id, req.user);
  sendSuccess(res, { message: 'Report deleted', data: null });
});

const getNearby = asyncHandler(async (req, res) => {
  const result = await reportService.getNearbyReports({
    latitude: req.query.latitude,
    longitude: req.query.longitude,
    radiusKm: req.query.radiusKm,
    query: req.query,
  });
  sendSuccess(res, { message: 'Nearby reports retrieved', data: result });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const result = await reportService.getAnalytics(req.query, req.user);
  sendSuccess(res, { message: 'Analytics retrieved', data: result });
});

const assignReport = asyncHandler(async (req, res) => {
  const result = await reportService.assignReport(req.params.id, req.body.authorityId, req.user);
  sendSuccess(res, { message: 'Report assigned', data: result });
});

const addComment = asyncHandler(async (req, res) => {
  const result = await reportService.addComment(req.params.id, req.body.comment, req.user);
  sendSuccess(res, { message: 'Comment added', data: result, statusCode: 201 });
});

module.exports = {
  assignReport,
  addComment,
  createReport,
  listReports,
  getReport,
  getPublicReport,
  updateStatus,
  resolveReport,
  voteReport,
  deleteReport,
  getNearby,
  getAnalytics,
};
