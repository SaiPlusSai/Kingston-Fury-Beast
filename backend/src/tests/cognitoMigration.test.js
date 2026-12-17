const assert = require('node:assert/strict');
const { mock, test } = require('node:test');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');
const { hashPassword } = require('../utils/password');

const send = mock.fn();
mock.method(DynamoDBDocumentClient, 'from', () => ({ send }));
const { handler } = require('../aws/cognitoMigration');

test('migrates an active legacy account with its existing password', async () => {
  const password = 'ExistingPass123!';
  const account = { isActive: true, name: 'Legacy User', password: await hashPassword(password) };
  send.mock.mockImplementation(async () => ({ Items: [account] }));
  const event = {
    triggerSource: 'UserMigration_Authentication',
    userName: 'LEGACY@example.com',
    request: { password },
  };

  const result = await handler(event);
  assert.equal(result.response.finalUserStatus, 'CONFIRMED');
  assert.equal(result.response.messageAction, 'SUPPRESS');
  assert.deepEqual(result.response.userAttributes, {
    email: 'legacy@example.com',
    name: 'Legacy User',
    email_verified: 'false',
  });
  await assert.rejects(
    handler({ ...event, request: { password: 'wrong' } }),
    /Invalid credentials/,
  );
  send.mock.mockImplementation(async () => ({ Items: [{ ...account, isActive: false }] }));
  await assert.rejects(handler(event), /Invalid credentials/);
  await assert.rejects(
    handler({ ...event, triggerSource: 'UserMigration_ForgotPassword' }),
    /Legacy sign-in required/,
  );
});
