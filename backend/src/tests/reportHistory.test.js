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

test('assignment and comments require authorized actors and appear in the timeline', async (t) => {
  const report = { reportId: 'r1', userId: 'owner', status: 'pending' };
  t.mock.method(reports, 'findById', async () => report);
  t.mock.method(reports, 'update', async (_id, values) => ({ ...report, ...values }));
  t.mock.method(users, 'findById', async (id) => ({
    userId: id, name: id, role: id === 'staff' ? 'admin' : 'citizen', isActive: true,
  }));
  const entries = [];
  t.mock.method(logs, 'create', async (entry) => { entries.push(entry); });
  t.mock.method(logs, 'findReportEvents', async () => entries);
  const owner = { userId: 'owner', role: 'citizen' };
  const admin = { userId: 'staff', role: 'admin' };
  await assert.rejects(service.assignReport('r1', 'staff', owner));
  await assert.rejects(service.assignReport('r1', 'owner', admin));
  await assert.rejects(service.addComment('r1', 'No autorizado', { userId: 'other', role: 'citizen' }));
  await service.assignReport('r1', 'staff', admin);
  await service.addComment('r1', 'En seguimiento', admin);
  await service.addComment('r1', 'Gracias', owner);
  const detail = await service.getReportDetail('r1', owner);
  assert.equal(detail.activityLog.length, 3);
  assert.equal(detail.activityLog[0].authorityName, 'staff');
  assert.equal(detail.activityLog[1].comment, 'En seguimiento');
  assert.equal(detail.activityLog[2].authorRole, 'citizen');
  assert.ok(detail.activityLog.every((entry) => !('performedBy' in entry)));
});
