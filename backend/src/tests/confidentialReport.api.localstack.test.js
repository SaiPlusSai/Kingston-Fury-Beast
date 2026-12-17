const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { test } = require('node:test');
const {
  CreateTableCommand,
  DeleteTableCommand,
  waitUntilTableExists,
} = require('@aws-sdk/client-dynamodb');
const { ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');

const table = `Halo-Confidential-Test-${randomUUID()}`;
Object.assign(process.env, {
  NODE_ENV: 'test',
  HALO_LOCAL: '1',
  API_PREFIX: '/api',
  USE_COGNITO: 'false',
  AWS_REGION: 'us-east-1',
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_SESSION_TOKEN: '',
  DYNAMODB_ENDPOINT: 'http://127.0.0.1:4566',
  DYNAMODB_TABLE_CONFIDENTIAL_REPORTS: table,
  CONFIDENTIAL_REPORTS_ENABLED: 'true',
  CONFIDENTIAL_REPORTS_HOURS: 'Horario de prueba',
  CONFIDENTIAL_REPORTS_REVIEWERS: 'reviewer-1,reviewer-2',
  CONFIDENTIAL_REPORTS_RETENTION_DAYS: '7',
});

const app = require('../app');
const { getDynamoDbClient, getDynamoDbDocClient } = require('../aws/clients');
const { tableSchemas } = require('../config/aws');
const { signAccessToken } = require('../utils/jwt');

const token = (userId, role) =>
  signAccessToken({ userId, role, email: `${userId}@example.invalid` });
const citizen = token('citizen', 'citizen');
const reviewer1 = token('reviewer-1', 'admin');
const reviewer2 = token('reviewer-2', 'admin');
const staff = token('admin', 'admin');

test('web REST protects, assigns, audits and tracks a confidential case in DynamoDB', async (t) => {
  const client = getDynamoDbClient();
  const document = getDynamoDbDocClient();
  await client.send(
    new CreateTableCommand({ ...tableSchemas.confidentialReports, BillingMode: 'PAY_PER_REQUEST' }),
  );
  t.after(() => client.send(new DeleteTableCommand({ TableName: table })));
  await waitUntilTableExists({ client, maxWaitTime: 30 }, { TableName: table });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api`;

  async function call(path, { access, body, method = 'GET', root = '/confidential-reports' } = {}) {
    const response = await fetch(url + root + path, {
      method,
      headers: {
        ...(access && { Authorization: `Bearer ${access}` }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
    if (root === '/confidential-reports')
      assert.equal(response.headers.get('cache-control'), 'no-store');
    const { data } = await response.json();
    return { status: response.status, data };
  }

  assert.deepEqual((await call('/settings')).data, {
    acceptingReports: true,
    hours: 'Horario de prueba',
    retentionDays: 7,
  });
  assert.deepEqual((await call('/reviewer', { access: staff })).data, { canReview: false });
  assert.deepEqual((await call('/reviewer', { access: reviewer1 })).data, { canReview: true });
  for (const access of [staff, citizen, token('reviewer-1', 'citizen')]) {
    assert.equal((await call('/cases', { access })).status, 403);
  }
  assert.equal((await call('/cases')).status, 401);

  const payload = {
    requestId: randomUUID(),
    title: 'Reporte ficticio en una parada',
    category: 'psychological',
    description: 'Descripción ficticia para comprobar el flujo privado.',
    relationship: 'other',
    reference: 'Parada de prueba',
    contact: { channel: 'email', destination: 'demo@example.invalid', safeTime: 'Por la mañana' },
    location: { latitude: -16.5, longitude: -68.15, source: 'device', accuracy: 12 },
    acknowledged: true,
  };
  const submit = (body) => call('', { method: 'POST', access: citizen, body });
  assert.equal((await submit({ ...payload, acknowledged: false })).status, 422);
  for (const invalid of [
    { title: '  ' },
    { description: 'breve' },
    { category: 'invalid' },
    { relationship: 'invalid' },
    { contact: { channel: 'email', destination: 'invalid' } },
  ])
    assert.equal((await submit({ ...payload, ...invalid })).status, 422);
  assert.equal(
    (await submit({ ...payload, location: { latitude: 91, longitude: -68, accuracy: 12 } })).status,
    422,
  );
  for (const location of [
    undefined,
    null,
    { latitude: '-16', longitude: -68, source: 'device', accuracy: 12 },
    { latitude: -16, longitude: 181, source: 'map' },
    { latitude: -16, longitude: -68, source: 'device', accuracy: 0 },
    { latitude: -16, longitude: -68, source: 'device' },
    { latitude: -16, longitude: -68, source: 'map', accuracy: 12 },
  ]) {
    assert.equal((await submit({ ...payload, location })).status, 422);
  }
  const [first, retry] = await Promise.all([submit(payload), submit(payload)]);
  assert.equal(first.status, 201);
  assert.deepEqual(retry, first);
  assert.equal(
    (await submit({ ...payload, location: { ...payload.location, accuracy: 15 } })).status,
    409,
  );
  const { folio } = first.data;

  const getStatus = (access) => call('/status', { method: 'POST', access, body: { folio } });
  assert.deepEqual(await getStatus(citizen), { status: 200, data: first.data });
  assert.equal((await getStatus(token('other', 'citizen'))).status, 404);
  const queue = (await call('/cases', { access: reviewer1 })).data;
  assert.deepEqual(queue.items, [
    {
      ...first.data,
      assignment: 'available',
      location: payload.location,
      title: payload.title,
      category: payload.category,
      priority: 'unassessed',
    },
  ]);
  assert.equal(first.data.location, undefined);
  assert.equal(first.data.description, undefined);
  assert.equal((await call('/cases/' + folio, { access: reviewer1 })).status, 404);

  const update = (access, action, confirmed) =>
    call('/cases/' + folio, {
      method: 'PATCH',
      access,
      body: { action, confirmed },
    });
  const claims = await Promise.all([update(reviewer1, 'claim'), update(reviewer2, 'claim')]);
  assert.deepEqual(claims.map(({ status }) => status).sort(), [200, 409]);
  const winner = claims[0].status === 200 ? reviewer1 : reviewer2;
  const other = winner === reviewer1 ? reviewer2 : reviewer1;
  assert.equal((await call('/cases/' + folio, { access: other })).status, 404);
  assert.equal((await update(other, 'close')).status, 404);
  const detail = (await call('/cases/' + folio, { access: winner })).data;
  assert.deepEqual(detail.location, payload.location);
  for (const field of [
    'title',
    'category',
    'description',
    'relationship',
    'reference',
    'contact',
  ]) {
    assert.deepEqual(detail[field], payload[field]);
  }
  assert.equal(detail.ownerId, undefined);
  const review = {
    revision: detail.revision,
    priority: 'urgent',
    nextAction: 'Valorar contacto seguro según protocolo',
    followUpDate: '2026-12-18',
    note: 'Nota ficticia de revisión.',
  };
  const saveReview = (access, body) =>
    call('/cases/' + folio + '/review', {
      method: 'PATCH',
      access,
      body,
    });
  assert.equal((await saveReview(staff, review)).status, 403);
  assert.equal((await saveReview(other, review)).status, 404);
  assert.equal((await saveReview(winner, { ...review, priority: 'invalid' })).status, 422);
  assert.equal((await saveReview(winner, { ...review, followUpDate: '2026-02-31' })).status, 422);
  const saved = await saveReview(winner, review);
  assert.equal(saved.status, 200);
  assert.equal(saved.data.review.notes[0].text, review.note);
  assert.equal(saved.data.review.followUpDate, review.followUpDate);
  assert.equal((await saveReview(winner, review)).status, 409);
  const reviewed = (await call('/cases/' + folio, { access: winner })).data;
  assert.deepEqual(reviewed.review, saved.data.review);
  const reviewedQueue = (await call('/cases', { access: winner })).data.items[0];
  assert.equal(reviewedQueue.priority, 'urgent');
  assert.equal(reviewedQueue.followUpDate, review.followUpDate);
  assert.equal(reviewedQueue.notes, undefined);
  assert.equal((await getStatus(citizen)).data.review, undefined);

  assert.equal((await update(winner, 'release')).status, 200);
  assert.equal((await call('/cases/' + folio, { access: winner })).status, 404);
  assert.equal((await update(other, 'claim')).status, 200);
  assert.equal((await update(other, 'refer')).status, 422);
  assert.equal((await update(other, 'refer', true)).data.status, 'referred');
  assert.equal((await update(other, 'close')).data.status, 'closed');
  assert.equal((await getStatus(citizen)).data.status, 'closed');

  const publicIncident = await call('/' + folio + '/public', { root: '/reports', access: citizen });
  assert.ok([404, 422].includes(publicIncident.status));

  const { Items } = await document.send(new ScanCommand({ TableName: table }));
  assert.equal(Items.filter(({ queue: key }) => key === 'cases').length, 1);
  const audit = Items.filter(({ action }) => action);
  assert.deepEqual(audit.map(({ action }) => action).sort(), [
    'claim',
    'claim',
    'close',
    'read',
    'read',
    'refer',
    'release',
    'review',
  ]);
  assert.ok(
    audit.every(
      ({ description, contact, actorId, expiresAt }) =>
        !description && !contact && actorId && expiresAt > Date.now() / 1000,
    ),
  );

  await document.send(
    new UpdateCommand({
      TableName: table,
      Key: { recordId: folio },
      UpdateExpression: 'SET expiresAt = :expired',
      ExpressionAttributeValues: { ':expired': 1 },
    }),
  );
  assert.equal((await getStatus(citizen)).status, 404);
  assert.equal((await call('/cases/' + folio, { access: other })).status, 404);

  const adjusted = await submit({
    ...payload,
    requestId: randomUUID(),
    location: { latitude: -16.501, longitude: -68.14, source: 'map' },
    contact: undefined,
  });
  assert.equal(adjusted.status, 201);
  const adjustedFolio = adjusted.data.folio;
  assert.equal(
    (
      await call('/cases/' + adjustedFolio, {
        method: 'PATCH',
        access: reviewer1,
        body: { action: 'claim' },
      })
    ).status,
    200,
  );
  const adjustedDetail = (await call('/cases/' + adjustedFolio, { access: reviewer1 })).data;
  assert.deepEqual(adjustedDetail.location, {
    latitude: -16.501,
    longitude: -68.14,
    source: 'map',
  });
  assert.equal(adjustedDetail.contact, undefined);
});
