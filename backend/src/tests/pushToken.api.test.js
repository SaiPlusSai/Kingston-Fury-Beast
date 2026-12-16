process.env.NODE_ENV = 'test';

const assert = require('node:assert/strict');
const http = require('node:http');
const { test } = require('node:test');
const app = require('../app');
const userRepository = require('../repositories/user.repository');
const activityLogRepository = require('../repositories/activityLog.repository');
const { signAccessToken } = require('../utils/jwt');
const { ROLES } = require('../constants/roles');
const pushNotificationService = require('../services/pushNotification.service');

test('POST/DELETE /api/users/push-token binds, deduplicates, switches accounts, and unlinks on logout', async (t) => {
  const users = new Map([
    [
      'usr-a',
      {
        userId: 'usr-a',
        email: 'a@halo.com',
        role: ROLES.CITIZEN,
        name: 'Ciudadano A',
        isActive: true,
        pushTokens: [],
      },
    ],
    [
      'usr-b',
      {
        userId: 'usr-b',
        email: 'b@halo.com',
        role: ROLES.CITIZEN,
        name: 'Ciudadano B',
        isActive: true,
        pushTokens: [],
      },
    ],
  ]);

  t.mock.method(userRepository, 'findById', async (id) => users.get(id) || null);
  t.mock.method(userRepository, 'findByEmail', async (email) =>
    Array.from(users.values()).find((u) => u.email === email) || null,
  );
  t.mock.method(userRepository, 'findAll', async () => Array.from(users.values()));
  t.mock.method(activityLogRepository, 'create', async () => undefined);
  t.mock.method(userRepository, 'update', async (id, updates) => {
    const current = users.get(id);
    if (!current) return null;
    const next = { ...current, ...updates, updatedAt: new Date().toISOString() };
    users.set(id, next);
    return next;
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://localhost:${port}/api`;

  const tokenA = signAccessToken({ userId: 'usr-a', email: 'a@halo.com', role: ROLES.CITIZEN });
  const tokenB = signAccessToken({ userId: 'usr-b', email: 'b@halo.com', role: ROLES.CITIZEN });

  try {
    // 1. Requires authentication
    const unauth = await fetch(`${baseUrl}/users/push-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pushToken: 'ExponentPushToken[abc]', platform: 'android' }),
    });
    assert.equal(unauth.status, 401);

    // 2. Rejects non-Expo / invalid push token format
    const invalidToken = await fetch(`${baseUrl}/users/push-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        pushToken: 'fcm-raw-native-token-without-expo-wrapper',
        platform: 'android',
        deviceId: 'dev-1',
      }),
    });
    assert.equal(invalidToken.status, 422);

    // 3. Registers Expo push token for user A and deduplicates same deviceId
    const register1 = await fetch(`${baseUrl}/users/push-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        pushToken: 'ExponentPushToken[token-1]',
        platform: 'android',
        deviceId: 'dev-1',
      }),
    });
    assert.equal(register1.status, 200);
    const body1 = await register1.json();
    assert.equal(body1.success, true);
    assert.equal(body1.message, 'Push token registrado exitosamente');
    assert.equal(users.get('usr-a').pushTokens.length, 1);

    // Token rotation on same deviceId updates instead of duplicating
    const register2 = await fetch(`${baseUrl}/users/push-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        pushToken: 'ExponentPushToken[token-2]',
        platform: 'android',
        deviceId: 'dev-1',
      }),
    });
    assert.equal(register2.status, 200);
    assert.equal(users.get('usr-a').pushTokens.length, 1);
    assert.equal(users.get('usr-a').pushTokens[0].pushToken, 'ExponentPushToken[token-2]');

    // 4. Account switch on same device detaches token from user A and assigns to user B
    const switchAcc = await fetch(`${baseUrl}/users/push-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({
        pushToken: 'ExponentPushToken[token-2]',
        platform: 'android',
        deviceId: 'dev-1',
      }),
    });
    assert.equal(switchAcc.status, 200);
    assert.equal(users.get('usr-a').pushTokens.length, 0);
    assert.equal(users.get('usr-b').pushTokens.length, 1);

    // 5. Logout unlinks push token when sent
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({
        pushToken: 'ExponentPushToken[token-2]',
        deviceId: 'dev-1',
      }),
    });
    assert.equal(logoutRes.status, 200);
    assert.equal(users.get('usr-b').pushTokens.length, 0);

    // 6. Explicit DELETE /api/users/push-token unlinks token
    await fetch(`${baseUrl}/users/push-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        pushToken: 'ExponentPushToken[token-3]',
        platform: 'android',
        deviceId: 'dev-2',
      }),
    });
    assert.equal(users.get('usr-a').pushTokens.length, 1);

    const delRes = await fetch(`${baseUrl}/users/push-token`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ pushToken: 'ExponentPushToken[token-3]' }),
    });
    assert.equal(delRes.status, 200);
    assert.equal(users.get('usr-a').pushTokens.length, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('sendExpoPushToUser formats Android channelId/payload and prunes DeviceNotRegistered tokens', async (t) => {
  let user = {
    userId: 'usr-push',
    pushTokens: [{ pushToken: 'ExponentPushToken[stale-token]', platform: 'android', deviceId: 'd1' }],
  };

  t.mock.method(userRepository, 'findById', async () => user);
  t.mock.method(userRepository, 'update', async (_id, updates) => {
    user = { ...user, ...updates };
    return user;
  });

  const capturedBodies = [];
  t.mock.method(global, 'fetch', async (_url, init) => {
    capturedBodies.push(JSON.parse(init.body));
    return {
      ok: true,
      json: async () => ({
        data: [{ status: 'error', details: { error: 'DeviceNotRegistered' } }],
      }),
    };
  });

  await pushNotificationService.sendExpoPushToUser('usr-push', {
    title: 'Actualización',
    body: 'Tu reporte cambió a en progreso',
    data: {
      event: 'REPORT_STATUS_UPDATED',
      reportId: 'INC-123',
    },
  });

  assert.equal(capturedBodies.length, 1);
  assert.equal(capturedBodies[0][0].to, 'ExponentPushToken[stale-token]');
  assert.equal(capturedBodies[0][0].channelId, pushNotificationService.REPORT_UPDATES_CHANNEL_ID);
  assert.equal(capturedBodies[0][0].data.reportId, 'INC-123');
  assert.equal(user.pushTokens.length, 0);
});

