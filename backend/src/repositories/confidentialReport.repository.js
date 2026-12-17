const {
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
} = require('@aws-sdk/lib-dynamodb');
const { randomUUID } = require('node:crypto');
const { getDynamoDbDocClient } = require('../aws/clients');
const { tableNames } = require('../config/aws');

const TableName = tableNames.confidentialReports;
const queue = 'cases';
const send = (command) => getDynamoDbDocClient().send(command);

async function get(recordId) {
  const { Item } = await send(
    new GetCommand({ TableName, Key: { recordId }, ConsistentRead: true }),
  );
  return Item;
}

async function create(item) {
  try {
    await send(
      new PutCommand({
        TableName,
        Item: { ...item, queue, queueOrder: `${item.createdAt}#${item.recordId}` },
        ConditionExpression: 'attribute_not_exists(recordId)',
      }),
    );
    return true;
  } catch (error) {
    if (error.name === 'ConditionalCheckFailedException') return false;
    throw error;
  }
}

async function list(cursor, now) {
  const { Items, LastEvaluatedKey } = await send(
    new QueryCommand({
      TableName,
      IndexName: 'GSI_ConfidentialQueue',
      KeyConditionExpression: '#queue = :queue',
      FilterExpression: 'expiresAt > :now',
      ExpressionAttributeNames: { '#queue': 'queue' },
      ExpressionAttributeValues: { ':queue': queue, ':now': now },
      ExclusiveStartKey: cursor
        ? { recordId: cursor.split('#')[1], queue, queueOrder: cursor }
        : undefined,
      ScanIndexForward: false,
      Limit: 25,
    }),
  );
  return { items: Items, cursor: LastEvaluatedKey?.queueOrder || null };
}

async function audit(item, actorId, action, date, changes) {
  const condition = {
    TableName,
    Key: { recordId: item.recordId },
    ConditionExpression: '#revision = :current AND expiresAt > :now',
    ExpressionAttributeNames: { '#revision': 'revision' },
    ExpressionAttributeValues: {
      ':current': item.revision,
      ':now': Math.floor(date.getTime() / 1000),
    },
  };
  const caseOperation = changes
    ? {
        Update: {
          ...condition,
          UpdateExpression:
            'SET #status = :status, assignedTo = :assignedTo, updatedAt = :updatedAt, #revision = :next',
          ExpressionAttributeNames: { ...condition.ExpressionAttributeNames, '#status': 'status' },
          ExpressionAttributeValues: {
            ...condition.ExpressionAttributeValues,
            ':status': changes.status,
            ':assignedTo': changes.assignedTo,
            ':updatedAt': date.toISOString(),
            ':next': item.revision + 1,
          },
        },
      }
    : { ConditionCheck: condition };

  try {
    await send(
      new TransactWriteCommand({
        TransactItems: [
          caseOperation,
          {
            Put: {
              TableName,
              Item: {
                recordId: `audit#${item.recordId}#${randomUUID()}`,
                folio: item.recordId,
                actorId,
                action,
                createdAt: date.toISOString(),
                expiresAt: item.expiresAt,
              },
            },
          },
        ],
      }),
    );
    return true;
  } catch (error) {
    if (
      error.name === 'TransactionCanceledException' &&
      ['ConditionalCheckFailed', 'TransactionConflict'].includes(
        error.CancellationReasons?.[0]?.Code,
      )
    )
      return false;
    throw error;
  }
}

module.exports = { get, create, list, audit };
