const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { once } = require('node:events');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const { WebSocket } = require('ws');
const {
  CreateBucketCommand,
  DeleteBucketCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');

const endpoint = 'http://127.0.0.1:4566';
const usersTable = 'HaloVerificationUsers-' + randomUUID();
const predictionsBucket = 'halo-predictions-qa-' + randomUUID();
Object.assign(process.env, {
  HALO_LOCAL: '1',
  NODE_ENV: 'production',
  HALO_STAGE: 'production',
  AWS_REGION: 'us-east-1',
  AWS_ENDPOINT_URL: endpoint,
  AWS_ENDPOINT_URL_S3: endpoint,
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_SESSION_TOKEN: '',
  DYNAMODB_ENDPOINT: endpoint,
  DYNAMODB_TABLE_USERS: usersTable,
  DYNAMODB_TABLE_REPORTS: 'UrbanShield-Reports',
  DYNAMODB_TABLE_ACTIVITY_LOGS: 'UrbanShield-ActivityLogs',
  DYNAMODB_TABLE_WEBSOCKET_CONNECTIONS: 'UrbanShield-WebSocketConnections',
  DYNAMODB_TABLE_CHAT_SESSIONS: 'UrbanShield-ChatSessions',
  PREDICTIONS_BUCKET: predictionsBucket,
  S3_BUCKET_NAME: 'urbanshield-uploads-dev-local',
  USE_COGNITO: 'false',
  EMAIL_USER: 'test@example.invalid',
  EMAIL_PASS: 'test-only',
  USE_IN_MEMORY_STORE: 'false',
  SNS_TOPIC_EMERGENCY_ALERTS: '',
  GEMINI_API_KEY: '',
  JWT_ACCESS_SECRET: randomUUID(),
  JWT_REFRESH_SECRET: randomUUID(),
});

const createLocalServer = require('../localServer');
const reportRepository = require('../repositories/report.repository');
const userRepository = require('../repositories/user.repository');
const s3Service = require('../aws/s3.service');
const locationService = require('../aws/location.service');
const emailService = require('../services/email.service');
const { signAccessToken } = require('../utils/jwt');
const { getDynamoDbClient, getS3Client } = require('../aws/clients');
const {
  CreateTableCommand,
  DeleteTableCommand,
  waitUntilTableExists,
} = require('@aws-sdk/client-dynamodb');
const chatStatus = require('../websocket/handlers/statusHandler');

test('LocalStack evidence upload, idempotent creation and report access', async (t) => {
  t.mock.method(locationService, 'reverseGeocode', async () => null);
  let verificationCode;
  t.mock.method(emailService, 'sendVerificationCode', async (_email, code) => {
    verificationCode = code;
  });
  const server = createLocalServer().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const dynamo = getDynamoDbClient();
  await dynamo.send(
    new CreateTableCommand({
      TableName: usersTable,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'userId', AttributeType: 'S' },
        { AttributeName: 'email', AttributeType: 'S' },
      ],
      KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
      GlobalSecondaryIndexes: [
        {
          IndexName: 'GSI_Email',
          KeySchema: [{ AttributeName: 'email', KeyType: 'HASH' }],
          Projection: { ProjectionType: 'ALL' },
        },
      ],
    }),
  );
  t.after(() => dynamo.send(new DeleteTableCommand({ TableName: usersTable })));
  await waitUntilTableExists(
    { client: dynamo, maxWaitTime: 15, minDelay: 1, maxDelay: 2 },
    { TableName: usersTable },
  );

  async function createUser(role) {
    const userId = randomUUID();
    const user = { userId, role, email: userId + '@example.test', name: role, isActive: true };
    await userRepository.create(user);
    return user;
  }

  function api(path, user, { body, method = 'GET' } = {}) {
    return fetch(base + path, {
      method,
      headers: {
        ...(user ? { Authorization: 'Bearer ' + signAccessToken(user) } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  const credentials = { email: randomUUID() + '@example.com', password: randomUUID() };
  const signup = await api('/auth/register', null, {
    method: 'POST',
    body: {
      ...credentials,
      name: 'Ciudadano de prueba',
      residenceZone: 'Centro',
    },
  });
  assert.equal(signup.status, 201, await signup.clone().text());
  assert.equal((await signup.json()).data.verificationRequired, true);
  const confirmed = await api('/auth/confirm-email', null, {
    method: 'POST',
    body: { email: credentials.email, code: verificationCode },
  });
  assert.equal(confirmed.status, 200, await confirmed.clone().text());
  const login = await api('/auth/login', null, { method: 'POST', body: credentials });
  assert.equal(login.status, 200, await login.clone().text());
  const { data: registration } = await login.json();
  const owner = registration.user;
  assert.equal(owner.role, 'citizen');
  const socket = new WebSocket(
    `ws://127.0.0.1:${server.address().port}/ws?token=${registration.tokens.accessToken}`,
  );
  t.after(() => socket.terminate());
  await once(socket, 'open', { signal: AbortSignal.timeout(5000) });
  const citizen = await createUser('citizen');
  const admin = await createUser('admin');
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j7Z8AAAAASUVORK5CYII=',
    'base64',
  );
  const response = await api('/uploads/presigned-url', owner, {
    method: 'POST',
    body: { fileName: 'evidence.png', contentType: 'image/png', fileSize: png.length },
  });
  assert.equal(response.status, 200, await response.clone().text());
  const { data: evidence } = await response.json();
  t.after(() => s3Service.deleteObject(evidence.key));
  assert.equal(new URL(evidence.uploadUrl).origin, endpoint);
  const upload = await fetch(evidence.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/png' },
    body: png,
  });
  assert.equal(upload.ok, true, await upload.text());
  assert.equal(await s3Service.objectExists(evidence.key), true);

  const body = {
    clientRequestId: randomUUID(),
    title: 'Reporte de integración local',
    description: 'Evidencia sintética para la prueba de reportes.',
    category: 'otros',
    latitude: -16.4955,
    longitude: -68.1336,
    imageUrl: evidence.publicUrl,
    imageKeys: [evidence.key],
  };
  const first = await api('/reports', owner, { method: 'POST', body });
  assert.equal(first.status, 201, await first.clone().text());
  const { data: report } = await first.json();
  t.after(() => reportRepository.remove('reportId', report.reportId));
  const retry = await api('/reports', owner, { method: 'POST', body });
  assert.equal(retry.ok, true, await retry.clone().text());
  assert.equal((await retry.json()).data.reportId, report.reportId);

  const map = await api('/location/markers', admin);
  assert.equal(map.status, 200, await map.clone().text());
  const marker = (await map.json()).data.find((item) => item.id === report.reportId);
  assert.ok(marker, 'The administrator map must receive the new report');
  assert.equal(marker.latitude, body.latitude);
  assert.equal(marker.longitude, body.longitude);

  const nearby = await api(
    '/reports/nearby?latitude=-16.4955&longitude=-68.1336&radiusKm=5&limit=100&page=1',
    owner,
  );
  assert.equal(nearby.status, 200);
  const { data: nearbyPage } = await nearby.json();
  const nearbyReport = nearbyPage.data.find((item) => item.reportId === report.reportId);
  assert.ok(nearbyReport);
  assert.equal(nearbyReport.distanceKm, 0);
  assert.ok(nearbyPage.pagination.total >= 1);
  for (const status of ['pending', 'in_progress', 'dispatched']) {
    const page = await api('/reports?status=' + status + '&limit=1', owner);
    assert.equal(page.status, 200);
    assert.equal(typeof (await page.json()).data.pagination.total, 'number');
  }

  const reportPath = '/reports/' + report.reportId;
  assert.equal((await api(reportPath)).status, 401);
  assert.equal((await api(reportPath, citizen)).status, 403);
  assert.equal((await api(reportPath, citizen, { method: 'DELETE' })).status, 403);
  assert.equal((await api(reportPath, admin)).status, 200);
  const read = await api(reportPath, owner);
  assert.equal(read.status, 200);
  const { data: readable } = await read.json();
  const download = await fetch(readable.imageUrls[0]);
  assert.equal(download.status, 200);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), png);

  const notification = once(socket, 'message').then(([payload]) => JSON.parse(payload));
  const update = await api(reportPath + '/status', admin, {
    method: 'PATCH',
    body: { status: 'resolved' },
  });
  assert.equal(update.status, 200, await update.clone().text());
  let notificationTimeout;
  try {
    const delivered = await Promise.race([
      notification,
      new Promise((_, reject) => {
        notificationTimeout = setTimeout(() => reject(new Error('WebSocket notification timed out')), 5000);
      }),
    ]);
    assert.equal(delivered.event, 'REPORT_STATUS_UPDATED');
    assert.equal(delivered.data.reportId, report.reportId);
    assert.equal(delivered.data.status, 'resolved');
  } finally {
    clearTimeout(notificationTimeout);
  }
  const detail = await api(reportPath + '?includeHistory=true', owner);
  const { data: withHistory } = await detail.json();
  assert.ok(
    withHistory.activityLog.some(
      (event) => event.action === 'STATUS_UPDATED' && event.status === 'resolved',
    ),
  );
  const dashboard = await api('/reports?status=resolved&limit=100', admin);
  assert.ok((await dashboard.json()).data.data.some((item) => item.reportId === report.reportId));
  const notifications = await api('/notifications?unreadOnly=true', owner);
  assert.ok(
    (await notifications.json()).data.some(
      (item) => item.metadata?.reportId === report.reportId && item.type === 'update',
    ),
  );

  await t.test(
    'the report reaches daily aggregation',
    { skip: !process.env.HALO_QA_PYTHON },
    async () => {
      const helper = path.resolve(
        __dirname,
        '../../../prediction-service/tests/qa_local_report.py',
      );
      const { stdout } = await promisify(execFile)(
        process.env.HALO_QA_PYTHON,
        [helper, 'UrbanShield-Reports', report.reportId],
        { timeout: 60000 },
      );
      assert.ok(stdout.includes('"dailyCount": 1'), stdout);
    },
  );

  const message = '¿Cuál es el estado del reporte #' + report.reportId + '?';
  const allowed = await chatStatus({ ...owner, message });
  assert.ok(allowed.text.includes(body.description));
  const denied = await chatStatus({ ...citizen, message });
  assert.ok(!denied.text.includes(body.description));

  async function chat(text) {
    const received = once(socket, 'message', { signal: AbortSignal.timeout(5000) });
    socket.send(JSON.stringify({ action: 'sendMessage', message: text }));
    const [payload] = await received;
    return JSON.parse(payload);
  }
  assert.equal((await chat('Hola')).intent, 'greeting');
  const faq = await chat('Cuál es el número de bomberos');
  assert.equal(faq.intent, 'faq');
  assert.ok(faq.text.trim());
  assert.match((await chat(message)).text, new RegExp(report.reportId, 'i'));
  const chatDescription = 'Reporte de prueba generado mediante el WebSocket local';
  for (const [text, state] of [
    ['Quiero reportar un bache', 'ASK_CATEGORY'],
    ['3', 'ASK_DESCRIPTION'],
    [chatDescription, 'ASK_LOCATION'],
    ['GPS: [-16.4955, -68.1336] - La Paz', 'ASK_PHOTO'],
    ['1', 'CONFIRM'],
  ])
    assert.equal((await chat(text)).state, state);
  const sent = await chat('SÍ');
  assert.equal(sent.state, 'DONE');
  assert.ok(sent.reportId);
  t.after(() => reportRepository.remove('reportId', sent.reportId));
  const saved = await reportRepository.findById(sent.reportId, { consistentRead: true });
  assert.equal(saved.description, chatDescription);
  const chatReports = await api('/reports?status=pending&limit=100', admin);
  assert.ok(
    (await chatReports.json()).data.data.some(
      (item) => item.reportId === sent.reportId && item.latitude === -16.4955,
    ),
  );
  const broadcast = once(socket, 'message', { signal: AbortSignal.timeout(5000) });
  const change = await api(`/reports/${sent.reportId}/status`, admin, {
    method: 'PATCH',
    body: { status: 'resolved' },
  });
  assert.equal(change.status, 200);
  const [push] = await broadcast;
  assert.equal(JSON.parse(push).data.reportId, sent.reportId);
  assert.equal(JSON.parse(push).data.status, 'resolved');

  await t.test(
    'the same chat report reaches a published forecast and the admin API',
    { skip: !process.env.HALO_QA_PYTHON },
    async () => {
      const s3 = getS3Client();
      const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/La_Paz' }).format(
        new Date(),
      );
      const key = `forecasts/${day}.json`;
      await s3.send(new CreateBucketCommand({ Bucket: predictionsBucket }));
      t.after(async () => {
        await s3.send(new DeleteObjectCommand({ Bucket: predictionsBucket, Key: key }));
        await s3.send(new DeleteBucketCommand({ Bucket: predictionsBucket }));
      });
      const yesterday = new Date(`${day}T12:00:00Z`);
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      await reportRepository.update(sent.reportId, { createdAt: yesterday.toISOString() });
      const helper = path.resolve(
        __dirname,
        '../../../prediction-service/tests/qa_local_report.py',
      );
      await promisify(execFile)(
        process.env.HALO_QA_PYTHON,
        [helper, 'UrbanShield-Reports', sent.reportId, predictionsBucket, day],
        { timeout: 180000 },
      );
      const summary = await api('/admin/predictions/summary', admin);
      assert.equal(summary.status, 200, await summary.clone().text());
      const forecast = (await summary.json()).data;
      assert.equal(forecast.observed_reports, 1);
      assert.equal(forecast.forecast_date, day);
      const heatmap = await api('/admin/predictions/heatmap', admin);
      assert.equal(heatmap.status, 200);
      assert.equal((await heatmap.json()).points.length, 7);
    },
  );
});
