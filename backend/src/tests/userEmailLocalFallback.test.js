const assert = require('node:assert/strict');
const { test } = require('node:test');
const users = require('../repositories/user.repository');
const dynamo = require('../aws/dynamodb.service');

test('local emulation falls back to a full scan when the email index fails', async (t) => {
  const previousEnv = process.env.NODE_ENV;
  const previousEndpoint = process.env.DYNAMODB_ENDPOINT;
  t.after(() => {
    if (previousEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnv;
    if (previousEndpoint === undefined) delete process.env.DYNAMODB_ENDPOINT;
    else process.env.DYNAMODB_ENDPOINT = previousEndpoint;
    delete users.localEmailScanUntil;
  });
  process.env.NODE_ENV = 'development';
  process.env.DYNAMODB_ENDPOINT = 'http://127.0.0.1:4566';
  const query = t.mock.method(dynamo, 'query', async () => {
    throw new Error('index unavailable');
  });
  const scan = t.mock.method(dynamo, 'scanAll', async () => [
    { email: 'Test@example.invalid', userId: 'test' },
  ]);
  assert.equal((await users.findByEmail('TEST@example.invalid')).userId, 'test');
  assert.equal((await users.findByEmail('test@example.invalid')).userId, 'test');
  assert.equal(query.mock.callCount(), 1);
  assert.equal(scan.mock.callCount(), 2);
  process.env.NODE_ENV = 'production';
  await assert.rejects(users.findByEmail('test@example.invalid'), /index unavailable/);
  assert.equal(scan.mock.callCount(), 2);
});
