const assert = require('node:assert/strict');
const { test } = require('node:test');
const auth = require('../services/auth.service');
const users = require('../repositories/user.repository');
const cognito = require('../aws/cognito.service');
const { awsInfrastructure } = require('../config/aws');
const { hashPassword, comparePassword } = require('../utils/password');

test('changes the local password only after verifying the current password', async (t) => {
  const original = awsInfrastructure.cognito.useCognito;
  awsInfrastructure.cognito.useCognito = false;
  t.after(() => { awsInfrastructure.cognito.useCognito = original; });
  const password = await hashPassword('Current123!');
  t.mock.method(users, 'findById', async () => ({ userId: 'u1', password }));
  const update = t.mock.method(users, 'update', async () => undefined);
  await assert.rejects(auth.updatePassword('u1', { currentPassword: 'wrong', newPassword: 'New12345!' }));
  assert.equal(update.mock.callCount(), 0);
  await auth.updatePassword('u1', { currentPassword: 'Current123!', newPassword: 'New12345!' });
  assert.equal(await comparePassword('New12345!', update.mock.calls[0].arguments[1].password), true);
});

test('updates Cognito and removes any local password hash', async (t) => {
  const original = awsInfrastructure.cognito.useCognito;
  awsInfrastructure.cognito.useCognito = true;
  t.after(() => { awsInfrastructure.cognito.useCognito = original; });
  t.mock.method(users, 'findById', async () => ({ userId: 'u1', email: 'test@example.invalid' }));
  const change = t.mock.method(cognito, 'changePassword', async () => undefined);
  const update = t.mock.method(users, 'update', async () => undefined);
  await auth.updatePassword('u1', { currentPassword: 'Current123!', newPassword: 'New12345!' });
  assert.equal(change.mock.callCount(), 1);
  assert.equal(update.mock.callCount(), 1);
  assert.equal(update.mock.calls[0].arguments[1].password, null);
});
