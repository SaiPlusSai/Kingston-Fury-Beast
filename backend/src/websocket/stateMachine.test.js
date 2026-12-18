const assert = require('node:assert/strict');
const { mock, test } = require('node:test');
const clients = require('../aws/clients');
const reportService = require('../services/report.service');

mock.method(clients, 'getDynamoDbDocClient', () => ({ send: async () => ({}) }));
const { processReportStep, STATES } = require('./stateMachine');

test('preserves the draft after a failed write and confirms the same report on retry', async () => {
  const attempts = [];
  const save = mock.method(reportService, 'createReport', async (_, report) => {
    attempts.push(report);
    if (attempts.length === 1) throw new Error('DynamoDB unavailable');
    return { reportId: 'INC-confirmed' };
  });
  const userId = 'chat-persistence-test';
  for (const [message, expected] of [
    ['reportar', STATES.ASK_CATEGORY],
    ['3', STATES.ASK_DESCRIPTION],
    ['Bache profundo en el carril derecho frente a la plaza', STATES.ASK_LOCATION],
    ['GPS: [-16.5032, -68.1284] - La Paz', STATES.ASK_PHOTO],
    ['1', STATES.CONFIRM],
  ]) {
    assert.equal((await processReportStep(userId, message)).state, expected);
  }

  const failed = await processReportStep(userId, 'SÍ');
  assert.equal(failed.state, STATES.CONFIRM);
  assert.equal(failed.reportId, undefined);
  assert.match(failed.text, /reintentar/);

  const confirmed = await processReportStep(userId, 'SÍ');
  assert.equal(confirmed.state, STATES.DONE);
  assert.equal(confirmed.reportId, 'INC-confirmed');
  assert.equal(save.mock.callCount(), 2);
  assert.deepEqual(attempts[1], attempts[0]);
  assert.equal(attempts[1].latitude, -16.5032);
  assert.equal(attempts[1].longitude, -68.1284);
});

test('classifies natural-language categories', async () => {
  for (const [userId, message, category] of [
    ['fire-test', 'paso un incendio cerca de mi casa', 'Incendio / Fuga de gas'],
    ['road-test', 'hay un bache tremendo y no hay luz', 'Infraestructura / Bache / Luminaria'],
  ]) {
    await processReportStep(userId, 'reportar');
    const response = await processReportStep(userId, message);
    assert.ok(response.text.includes(category));
  }
});

test('uses an explicitly selected macrodistrict as an approximate location', async () => {
  const user = 'district-selection-test';
  await processReportStep(user, 'reportar');
  await processReportStep(user, '3');
  await processReportStep(user, 'Bache en el carril derecho');
  assert.equal(
    (await processReportStep(user, 'Macrodistrito Sur (Calacoto/Obrajes)')).state,
    STATES.ASK_PHOTO,
  );
  const confirmation = await processReportStep(user, '1');
  assert.match(confirmation.text, /Ubicación aproximada: macrodistrito Sur/);
});
