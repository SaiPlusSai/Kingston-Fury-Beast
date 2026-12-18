const assert = require('node:assert/strict');
const { test } = require('node:test');
const reports = require('../repositories/report.repository');
const users = require('../repositories/user.repository');
const activity = require('../repositories/activityLog.repository');
const service = require('../services/report.service');

test('votes from other users persist and return the updated report', async (t) => {
  const report = {
    reportId: 'report',
    userId: 'author',
    status: 'pending',
    upvotes: [],
    downvotes: [],
  };
  t.mock.method(reports, 'findById', async () => report);
  const update = t.mock.method(reports, 'update', async (_id, changes) => ({
    ...report,
    ...changes,
  }));
  t.mock.method(users, 'findById', async () => null);
  t.mock.method(activity, 'create', async () => undefined);
  const result = await service.voteReport('report', 'upvote', { userId: 'voter' });
  assert.deepEqual(result.upvotes, ['voter']);
  assert.equal(update.mock.callCount(), 1);
});

test('own, repeated and invalid votes are rejected', async (t) => {
  t.mock.method(reports, 'findById', async () => ({
    reportId: 'report',
    userId: 'author',
    upvotes: ['voter'],
    downvotes: [],
  }));
  await assert.rejects(
    service.voteReport('report', 'upvote', { userId: 'author' }),
    /propio reporte/,
  );
  await assert.rejects(
    service.voteReport('report', 'downvote', { userId: 'voter' }),
    /Ya has votado/,
  );
  await assert.rejects(
    service.voteReport('report', 'invalid', { userId: 'other' }),
    /Tipo de voto inválido/,
  );
});
