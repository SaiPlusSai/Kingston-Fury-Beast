process.env.NODE_ENV = 'test';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomUUID } = require('node:crypto');
const http = require('node:http');
const app = require('../app');
const { signAccessToken } = require('../utils/jwt');
const reports = require('../repositories/report.repository');
const users = require('../repositories/user.repository');
const activity = require('../repositories/activityLog.repository');
const location = require('../aws/location.service');
const notifications = require('../services/notification.service');
const sns = require('../aws/sns.service');

test('a web-created report is visible and votable from another client', async (t) => {
  const stored = new Map();
  t.mock.method(reports, 'createIfAbsent', async (report) => {
    stored.set(report.reportId, report);
    return report;
  });
  t.mock.method(reports, 'findById', async (id) => stored.get(id) || null);
  t.mock.method(reports, 'findWithFilters', async () => [...stored.values()]);
  t.mock.method(reports, 'countByCityCode', async () => stored.size);
  t.mock.method(reports, 'update', async (id, changes) => {
    const result = { ...stored.get(id), ...changes };
    stored.set(id, result);
    return result;
  });
  t.mock.method(users, 'findById', async () => null);
  t.mock.method(activity, 'create', async () => undefined);
  t.mock.method(location, 'reverseGeocode', async () => null);
  t.mock.method(notifications, 'notifyReportCreated', async () => undefined);
  t.mock.method(sns, 'publishEmergencyAlert', async () => undefined);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const token = (id) =>
    signAccessToken({ userId: id, email: id + '@example.invalid', role: 'citizen' });
  const request = (path, bearer, body) =>
    fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + bearer, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  const author = token('author');
  const voter = token('voter');
  const created = await request('/reports', author, {
    clientRequestId: randomUUID(),
    title: 'Semáforo sin luz',
    description: 'El semáforo de la plaza no funciona.',
    category: 'infraestructura',
    latitude: -16.5,
    longitude: -68.1,
  });
  assert.equal(created.status, 201);
  const report = (await created.json()).data;
  const map = await request('/location/markers', voter);
  assert.equal(map.status, 200);
  const marker = (await map.json()).data.find((item) => item.id === report.reportId);
  assert.equal(marker.voteState, 'available');
  const voted = await request('/reports/' + report.reportId + '/vote', voter, {
    voteType: 'upvote',
  });
  assert.equal(voted.status, 200);
  const refreshed = await request('/location/markers', voter);
  const updated = (await refreshed.json()).data.find((item) => item.id === report.reportId);
  assert.equal(updated.upvotesCount, 1);
  assert.equal(updated.voteState, 'upvote');
  const own = await request('/reports/' + report.reportId + '/vote', author, {
    voteType: 'upvote',
  });
  assert.equal(own.status, 403);
});
