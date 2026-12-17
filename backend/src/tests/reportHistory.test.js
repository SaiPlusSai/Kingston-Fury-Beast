const assert = require('node:assert/strict');
const { test } = require('node:test');
const reports = require('../repositories/report.repository');
const users = require('../repositories/user.repository');
const logs = require('../repositories/activityLog.repository');
const service = require('../services/report.service');
const { ROLES } = require('../constants/roles');

test('report history is authorized and exposes only public milestones', async (t) => {
  t.mock.method(reports, 'findById', async () => ({ reportId: 'r1', userId: 'owner', status: 'pending' }));
  t.mock.method(users, 'findById', async () => ({ name: 'Citizen' }));
  const history = t.mock.method(logs, 'findReportEvents', async () => [
    { activityId: '2', entityType: 'report', entityId: 'r1', action: 'STATUS_UPDATED', createdAt: '2026-01-02', metadata: { status: 'resolved', privateNote: 'hidden' }, performedBy: 'staff' },
    { activityId: '1', entityType: 'report', entityId: 'r1', action: 'REPORT_CREATED', createdAt: '2026-01-01' },
    { activityId: '3', entityType: 'report', entityId: 'r2', action: 'STATUS_UPDATED', createdAt: '2026-01-03' },
    { activityId: '4', entityType: 'report', entityId: 'r1', action: 'REPORT_VOTED', createdAt: '2026-01-04' },
  ]);
  await assert.rejects(service.getReportDetail('r1', { userId: 'other', role: ROLES.CITIZEN }));
  assert.equal(history.mock.callCount(), 0);
  const report = await service.getReportDetail('r1', { userId: 'owner', role: ROLES.CITIZEN });
  assert.deepEqual(report.activityLog, [
    { id: '1', action: 'REPORT_CREATED', createdAt: '2026-01-01' },
    { id: '2', action: 'STATUS_UPDATED', createdAt: '2026-01-02', status: 'resolved' },
  ]);
});
