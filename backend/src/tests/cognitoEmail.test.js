const assert = require('node:assert/strict');
const { test } = require('node:test');
const cognito = require('../aws/cognito.service');
const { SignUpCommand, AdminInitiateAuthCommand } = require('@aws-sdk/client-cognito-identity-provider');

test('production rejects an incomplete Cognito configuration', (t) => {
  const { env, validateEnv } = require('../config/env');
  const previous = { production: env.isProduction, ...env.cognito };
  t.after(() => {
    env.isProduction = previous.production;
    Object.assign(env.cognito, previous);
    delete env.cognito.production;
  });
  env.isProduction = true;
  Object.assign(env.cognito, { useCognito: true, userPoolId: '', clientId: '' });
  assert.throws(validateEnv, /COGNITO_USER_POOL_ID/);
});

test('Cognito sends verification through signup and never auto-confirms', async (t) => {
  const previous = { enabled: cognito.enabled, userPoolId: cognito.userPoolId, clientId: cognito.clientId };
  Object.assign(cognito, { enabled: true, userPoolId: 'us-east-1_example', clientId: 'example' });
  t.after(() => Object.assign(cognito, previous));
  const send = t.mock.method(cognito.client, 'send', async () => ({ UserConfirmed: false }));
  const result = await cognito.signUp({ email: 'citizen@example.invalid', password: 'Password123!', name: 'Ciudadano' });
  assert.equal(result.UserConfirmed, false);
  const command = send.mock.calls[0].arguments[0];
  assert.ok(command instanceof SignUpCommand);
  assert.deepEqual(command.input.UserAttributes.map((attribute) => attribute.Name), ['email', 'name']);
  await assert.rejects(cognito.signUp({ email: 'citizen@example.invalid', autoConfirm: true }));
  assert.equal(send.mock.callCount(), 1);
});

test('Cognito login uses the server-side password flow', async (t) => {
  const previous = { enabled: cognito.enabled, userPoolId: cognito.userPoolId, clientId: cognito.clientId };
  Object.assign(cognito, { enabled: true, userPoolId: 'us-east-1_example', clientId: 'example' });
  t.after(() => Object.assign(cognito, previous));
  const send = t.mock.method(cognito.client, 'send', async () => ({ AuthenticationResult: { IdToken: 'test' } }));
  assert.equal((await cognito.signIn({ email: 'citizen@example.invalid', password: 'Password123!' })).IdToken, 'test');
  const command = send.mock.calls[0].arguments[0];
  assert.ok(command instanceof AdminInitiateAuthCommand);
  assert.equal(command.input.AuthFlow, 'ADMIN_USER_PASSWORD_AUTH');
});
