const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');

Object.assign(process.env, {
  HALO_LOCAL: '1', AWS_REGION: 'us-east-1', AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test', AWS_SESSION_TOKEN: '',
  DYNAMODB_ENDPOINT: 'http://127.0.0.1:4566', DYNAMODB_TABLE_REPORTS: 'UrbanShield-Reports',
});
const reports = require('../repositories/report.repository');
const service = require('../services/report.service');

test('DynamoDB cursor pages are scoped to the citizen and combine filters', async (t) => {
  const userId = 'cursor-' + randomUUID();
  const records = Array.from({ length: 6 }, (_, i) => ({
    reportId: randomUUID(), userId, createdAt: '2026-01-0' + (i + 1) + 'T00:00:00.000Z',
    status: i % 2 ? 'pending' : 'resolved', category: i < 4 ? 'incendio' : 'otros',
  }));
  for (const report of records) {
    await reports.create(report);
    t.after(() => reports.remove('reportId', report.reportId));
  }
  t.mock.method(service, '_attachReporterInfo', async (items) => items);
  const citizen = { userId, role: 'citizen' };
  const query = { cursorMode: true, limit: 2, statuses: ['pending', 'resolved'], categories: ['incendio'] };
  const first = await service.listReports(query, citizen);
  assert.equal(first.data.length, 2);
  assert.ok(first.nextKey);
  const second = await service.listReports({ ...query, lastKey: first.nextKey }, citizen);
  assert.equal(second.data.length, 2);
  assert.equal(new Set([...first.data, ...second.data].map((item) => item.reportId)).size, 4);
  assert.ok([...first.data, ...second.data].every((item) => item.category === 'incendio'));
  await assert.rejects(service.listReports({ ...query, lastKey: first.nextKey }, { userId: 'other', role: 'citizen' }));
  await assert.rejects(service.listReports({ ...query, lastKey: 'invalid' }, citizen));
});
