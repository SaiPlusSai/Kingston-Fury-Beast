const assert = require('node:assert/strict');
const { test } = require('node:test');
const auth = require('../services/auth.service');
const users = require('../repositories/user.repository');
const logs = require('../repositories/activityLog.repository');
const email = require('../services/email.service');
const cognito = require('../aws/cognito.service');
const { awsInfrastructure } = require('../config/aws');

test('public web registration always requests verification', async (t) => {
  const express = require('express');
  const controller = require('../controllers/auth.controller');
  const register = t.mock.method(auth, 'register', async () => ({ verificationRequired: true }));
  const app = express();
  app.use(express.json());
  app.post('/register', controller.register);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await require('node:events').once(server, 'listening');
  const response = await fetch(`http://127.0.0.1:${server.address().port}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'web@example.invalid', requireEmailVerification: false }),
  });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.verificationRequired, true);
  assert.deepEqual(register.mock.calls[0].arguments[1], { requireVerification: true });
});

test('local verification rejects invalid codes and activates only after confirmation', async (t) => {
  const previous = awsInfrastructure.cognito.useCognito;
  awsInfrastructure.cognito.useCognito = false;
  t.after(() => { awsInfrastructure.cognito.useCognito = previous; });
  let user;
  let code;
  t.mock.method(users, 'findByEmail', async () => user || null);
  t.mock.method(users, 'create', async (value) => { user = value; });
  t.mock.method(users, 'update', async (_id, values) => { user = { ...user, ...values }; });
  t.mock.method(logs, 'create', async () => undefined);
  t.mock.method(email, 'sendVerificationCode', async (_address, value) => { code = value; });
  const result = await auth.register({
    email: 'citizen@example.invalid', name: 'Ciudadano', password: 'Password123!',
  }, { requireVerification: true });
  assert.equal(result.verificationRequired, true);
  assert.equal(user.isActive, false);
  assert.match(code, /^\d{6}$/);
  await assert.rejects(auth.confirmEmail(user.email, code === '000000' ? '111111' : '000000'));
  await auth.confirmEmail(user.email, code);
  assert.equal(user.isActive, true);
  assert.equal(user.verificationHash, null);
  await assert.rejects(auth.confirmEmail(user.email, code));
});

test('Cognito registrations require confirmation even for legacy clients', async (t) => {
  const previous = awsInfrastructure.cognito.useCognito;
  awsInfrastructure.cognito.useCognito = true;
  t.after(() => { awsInfrastructure.cognito.useCognito = previous; });
  let user;
  t.mock.method(users, 'findByEmail', async () => user || null);
  t.mock.method(users, 'create', async (value) => { user = value; });
  t.mock.method(users, 'update', async (_id, values) => { user = { ...user, ...values }; });
  t.mock.method(logs, 'create', async () => undefined);
  const signUp = t.mock.method(cognito, 'signUp', async () => ({ UserConfirmed: false }));
  const confirm = t.mock.method(cognito, 'confirmSignUp', async () => undefined);
  const result = await auth.register({ email: 'web@example.invalid', name: 'Ciudadano', password: 'Password123!' });
  assert.equal(result.verificationRequired, true);
  assert.equal(signUp.mock.calls[0].arguments[0].autoConfirm, false);
  assert.equal(user.isActive, false);
  assert.equal(user.password, null);
  await auth.confirmEmail(user.email, '123456');
  assert.equal(confirm.mock.callCount(), 1);
  assert.equal(user.isActive, true);
});
