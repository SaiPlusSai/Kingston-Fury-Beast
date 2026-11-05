const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomUUID } = require('node:crypto');
const { createReportSchema } = require('../validators/report.validator');
const reports = require('../repositories/report.repository');
const users = require('../repositories/user.repository');
const activity = require('../repositories/activityLog.repository');
const notifications = require('../services/notification.service');
const sns = require('../aws/sns.service');
const location = require('../aws/location.service');
const reportService = require('../services/report.service');

test('simultaneous retries persist one report and emit one alert per citizen', async (t) => {
  const stored = new Map();
  const clientRequestId = randomUUID();
  const create = t.mock.method(reports, 'createIfAbsent', async (report) => {
    if (stored.has(report.reportId)) return null;
    stored.set(report.reportId, report);
    return report;
  });
  t.mock.method(reports, 'findById', async (id) => stored.get(id) || null);
  t.mock.method(reports, 'countByCityCode', async () => stored.size);
  t.mock.method(location, 'reverseGeocode', async () => null);
  t.mock.method(users, 'findById', async () => ({ trustScore: 50 }));
  t.mock.method(activity, 'create', async () => undefined);
  t.mock.method(notifications, 'notifyReportCreated', async () => undefined);
  const publish = t.mock.method(sns, 'publishEmergencyAlert', async () => undefined);
  const data = {
    clientRequestId,
    title: 'Reporte concurrente',
    description: 'Descripción para prueba de reintento.',
    category: 'otros',
    latitude: -16.5,
    longitude: -68.1,
  };
  assert.equal(createReportSchema.validate(data).error, undefined);
  assert.ok(createReportSchema.validate({ ...data, clientRequestId: 'invalid' }).error);

  const [first, retry] = await Promise.all([
    reportService.createReport('user-a', data),
    reportService.createReport('user-a', {
      ...data,
      clientRequestId: clientRequestId.toUpperCase(),
    }),
  ]);
  assert.equal(retry.reportId, first.reportId);
  assert.equal(stored.size, 1);
  assert.equal(create.mock.callCount(), 2);
  assert.equal(publish.mock.callCount(), 1);
  const other = await reportService.createReport('user-b', data);
  assert.notEqual(other.reportId, first.reportId);
  assert.equal(stored.size, 2);
});
