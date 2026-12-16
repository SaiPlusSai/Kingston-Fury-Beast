const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { once } = require('node:events');

const endpoint = 'http://127.0.0.1:4566';
const usersTable = 'HaloVerificationUsers-' + randomUUID();
Object.assign(process.env, {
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
  S3_BUCKET_NAME: 'urbanshield-uploads-dev-local',
  USE_COGNITO: 'false',
  USE_IN_MEMORY_STORE: 'false',
  SNS_TOPIC_EMERGENCY_ALERTS: '',
  JWT_ACCESS_SECRET: randomUUID(),
  JWT_REFRESH_SECRET: randomUUID(),
});

const app = require('../app');
const reportRepository = require('../repositories/report.repository');
const userRepository = require('../repositories/user.repository');
const s3Service = require('../aws/s3.service');
const { signAccessToken } = require('../utils/jwt');
const { getDynamoDbClient, getDynamoDbDocClient } = require('../aws/clients');
const {
  CreateTableCommand,
  DeleteTableCommand,
  waitUntilTableExists,
} = require('@aws-sdk/client-dynamodb');
const { DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const { handler: connectChat } = require('../websocket/connect');
const chatStatus = require('../websocket/handlers/statusHandler');

test('LocalStack evidence upload, idempotent creation and report access', async (t) => {
  const server = app.listen(0, '127.0.0.1');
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
    { TableName: usersTable }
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

  const signup = await api('/auth/register', null, {
    method: 'POST',
    body: {
      email: randomUUID() + '@example.com',
      password: randomUUID(),
      name: 'Ciudadano de prueba',
    },
  });
  assert.equal(signup.status, 201, await signup.clone().text());
  const { data: registration } = await signup.json();
  const owner = registration.user;
  assert.equal(owner.role, 'citizen');
  const connectionId = randomUUID();
  const connected = await connectChat({
    requestContext: { connectionId },
    headers: { Authorization: 'Bearer ' + registration.tokens.accessToken },
  });
  assert.equal(connected.statusCode, 200);
  t.after(() =>
    getDynamoDbDocClient().send(
      new DeleteCommand({
        TableName: 'UrbanShield-WebSocketConnections',
        Key: { connectionId },
      }),
    ),
  );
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

  const message = '¿Cuál es el estado del reporte #' + report.reportId + '?';
  const allowed = await chatStatus({ ...owner, message });
  assert.ok(allowed.text.includes(body.description));
  const denied = await chatStatus({ ...citizen, message });
  assert.ok(!denied.text.includes(body.description));
});
