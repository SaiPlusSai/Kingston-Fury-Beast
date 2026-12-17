const assert = require('node:assert/strict');
const { test } = require('node:test');
const auth = require('../services/auth.service');
const users = require('../repositories/user.repository');
const logs = require('../repositories/activityLog.repository');
const email = require('../services/email.service');
const { awsInfrastructure } = require('../config/aws');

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
    residenceZone: 'Centro', requireEmailVerification: true,
  });
  assert.equal(result.verificationRequired, true);
  assert.equal(user.isActive, false);
  assert.match(code, /^\d{6}$/);
  await assert.rejects(auth.confirmEmail(user.email, code === '000000' ? '111111' : '000000'));
  await auth.confirmEmail(user.email, code);
  assert.equal(user.isActive, true);
  assert.equal(user.verificationHash, null);
  await assert.rejects(auth.confirmEmail(user.email, code));
});
