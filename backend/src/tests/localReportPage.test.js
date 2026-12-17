const assert = require('node:assert/strict');
const { test } = require('node:test');
const reports = require('../repositories/report.repository');
const dynamo = require('../aws/dynamodb.service');

test('local report pages retain ownership, filters and cursor order when the index fails', async (t) => {
  const env = process.env.NODE_ENV;
  const endpoint = process.env.DYNAMODB_ENDPOINT;
  t.after(() => {
    if (env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = env;
    if (endpoint === undefined) delete process.env.DYNAMODB_ENDPOINT;
    else process.env.DYNAMODB_ENDPOINT = endpoint;
    delete reports.localUserPageScanUntil;
  });
  process.env.NODE_ENV = 'development';
  process.env.DYNAMODB_ENDPOINT = 'http://localhost:4566';
  const query = t.mock.method(dynamo, 'queryPage', async () => {
    throw new Error('index unavailable');
  });
  t.mock.method(dynamo, 'scanAll', async () => [
    { userId: 'a', reportId: '1', createdAt: '2026-12-01', status: 'pending' },
    { userId: 'a', reportId: '2', createdAt: '2026-12-02', status: 'pending' },
    { userId: 'b', reportId: '3', createdAt: '2026-12-03', status: 'pending' },
    { userId: 'a', reportId: '4', createdAt: '2026-12-04', status: 'resolved' },
  ]);
  const first = await reports.findUserPage('a', { statuses: ['pending'], limit: 1 });
  assert.deepEqual(
    first.items.map((x) => x.reportId),
    ['2'],
  );
  const second = await reports.findUserPage('a', {
    statuses: ['pending'],
    limit: 1,
    lastKey: first.lastKey,
  });
  assert.deepEqual(
    second.items.map((x) => x.reportId),
    ['1'],
  );
  assert.equal(second.lastKey, null);
  assert.equal(query.mock.callCount(), 1);
  process.env.NODE_ENV = 'production';
  await assert.rejects(reports.findUserPage('a', { limit: 1 }), /index unavailable/);
});
