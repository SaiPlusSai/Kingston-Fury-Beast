const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { SSMClient } = require('@aws-sdk/client-ssm');
const runtime = require('../runtime');

test('Lambda retries a failed SSM load and shares secure settings across concurrent requests', async (t) => {
  process.env.HALO_RUNTIME_PARAMETER = '/halo/production/runtime';
  process.env.NODE_ENV = 'production';
  const settings = {
    JWT_ACCESS_SECRET: randomUUID(),
    JWT_REFRESH_SECRET: randomUUID(),
    LOG_LEVEL: 'untrusted',
    CONFIDENTIAL_REPORTS_ENABLED: 'true',
    CONFIDENTIAL_REPORTS_REVIEWERS: 'ssm-test-reviewer',
    CONFIDENTIAL_REPORTS_HOURS: 'Horario de prueba',
    CONFIDENTIAL_REPORTS_RETENTION_DAYS: '7',
  };
  let reads = 0;
  t.mock.method(SSMClient.prototype, 'send', async (command) => {
    assert.deepEqual(command.input, {
      Name: '/halo/production/runtime',
      WithDecryption: true,
    });
    if (++reads === 1) throw new Error('Parameter temporarily unavailable');
    return { Parameter: { Value: JSON.stringify(settings) } };
  });
  const event = {
    version: '2.0',
    rawPath: '/api/health',
    rawQueryString: '',
    headers: { host: 'example.invalid' },
    requestContext: { http: { method: 'GET', path: '/api/health', sourceIp: '127.0.0.1' } },
  };
  const existingLogLevel = process.env.LOG_LEVEL;
  await assert.rejects(runtime.api(event, {}), /temporarily unavailable/);
  const results = await Promise.all([runtime.api(event, {}), runtime.api(event, {})]);
  assert.ok(results.every((response) => response.statusCode === 200));
  assert.equal(reads, 2);
  assert.equal(process.env.LOG_LEVEL, existingLogLevel);
  const settingsResponse = await runtime.api(
    {
      ...event,
      rawPath: '/api/confidential-reports/settings',
      requestContext: {
        http: { ...event.requestContext.http, path: '/api/confidential-reports/settings' },
      },
    },
    {},
  );
  assert.equal(settingsResponse.statusCode, 200);
  assert.deepEqual(JSON.parse(settingsResponse.body).data, {
    acceptingReports: true,
    hours: 'Horario de prueba',
    retentionDays: 7,
  });
});
