const assert = require('node:assert/strict');
const { test } = require('node:test');
const dynamo = require('../aws/dynamodb.service');
const location = require('../services/location.service');

test('map markers include every DynamoDB scan page and exclude hidden reports', async (t) => {
  const first = {
    reportId: 'first',
    latitude: -16.5,
    longitude: -68.1,
    status: 'pending',
    category: 'accidente',
  };
  const second = {
    reportId: 'second',
    latitude: -16.6,
    longitude: -68.2,
    status: 'verified',
    category: 'accidente',
  };
  const key = { reportId: 'first' };
  const client = dynamo.client;
  const calls = [];
  t.after(() => {
    dynamo.client = client;
  });
  dynamo.client = {
    send: async (command) => {
      calls.push(command.input);
      return calls.length === 1
        ? { Items: [first], LastEvaluatedKey: key }
        : { Items: [second, { ...first, reportId: 'hidden', status: 'cancelled' }] };
    },
  };
  const markers = await location.getMapMarkers({ category: 'accidente' });
  assert.deepEqual(markers.map((item) => item.id).sort(), ['first', 'second']);
  assert.deepEqual(calls[1].ExclusiveStartKey, key);
});
