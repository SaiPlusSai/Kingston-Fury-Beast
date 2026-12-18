const {
  GetCommand,
  BatchGetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
} = require('@aws-sdk/lib-dynamodb');
const { randomUUID } = require('node:crypto');
const { getDynamoDbDocClient } = require('../aws/clients');
const { tableNames } = require('../config/aws');
const { isLocalDynamoEndpoint } = require('../utils/localDynamoEndpoint');

const TableName = tableNames.confidentialReports;
const queue = 'cases';
const send = (command) => getDynamoDbDocClient().send(command);
let localQueueScanUntil = 0;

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

async function scanLocalQueue(cursor, now) {
  const items = [];
  let key;
  do {
    const page = await send(new ScanCommand({
      TableName,
      ConsistentRead: true,
      ProjectionExpression: 'recordId, #queue, queueOrder, #status, createdAt, updatedAt, assignedTo, expiresAt',
      FilterExpression: '#queue = :queue AND expiresAt > :now',
      ExpressionAttributeNames: { '#queue': 'queue', '#status': 'status' },
      ExpressionAttributeValues: { ':queue': queue, ':now': now },
      ...(key ? { ExclusiveStartKey: key } : {}),
    }));
    items.push(...(page.Items || []));
    key = page.LastEvaluatedKey;
  } while (key);
  const ordered = items.filter((item) => !cursor || item.queueOrder < cursor)
    .sort((a, b) => b.queueOrder.localeCompare(a.queueOrder));
  const Items = ordered.slice(0, 25);
  const last = Items[Items.length - 1];
  return { Items, LastEvaluatedKey: ordered.length > 25 && last ? { queueOrder: last.queueOrder } : null };
}

async function list(cursor, now) {
  let page;
  if (isLocalDynamoEndpoint() && Date.now() < localQueueScanUntil) {
    page = await scanLocalQueue(cursor, now);
  } else try {
    page = await send(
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
  } catch (error) {
    if (!isLocalDynamoEndpoint()) throw error;
    localQueueScanUntil = Date.now() + 60000;
    page = await scanLocalQueue(cursor, now);
  }
  const { Items, LastEvaluatedKey } = page;
  // Coordinates stay out of the secondary index and are read only for authorized reviewers.
  const keys = (Items || []).map(({ recordId }) => ({ recordId }));
  const records = new Map();
  let pending = keys;
  for (let attempt = 0; pending.length && attempt < 5; attempt += 1) {
    const result = await send(
      new BatchGetCommand({
        RequestItems: {
          [TableName]: {
            Keys: pending,
            ConsistentRead: true,
            ProjectionExpression:
              'recordId, #location, #title, #category, #review.#priority, #review.#followUpDate, expiresAt',
            ExpressionAttributeNames: {
              '#location': 'location',
              '#title': 'title',
              '#category': 'category',
              '#review': 'review',
              '#priority': 'priority',
              '#followUpDate': 'followUpDate',
            },
          },
        },
      }),
    );
    for (const item of result.Responses?.[TableName] || []) {
      if (item.expiresAt > now) records.set(item.recordId, item);
    }
    pending = result.UnprocessedKeys?.[TableName]?.Keys || [];
    if (pending.length) await new Promise((resolve) => setTimeout(resolve, 25 * 2 ** attempt));
  }
  if (pending.length) throw new Error('No se pudieron cargar las ubicaciones');
  return {
    items: (Items || []).map((item) => {
      const { location, title, category, review } = records.get(item.recordId) || {};
      return {
        ...item,
        location,
        title,
        category,
        priority: review?.priority,
        followUpDate: review?.followUpDate,
      };
    }),
    cursor: LastEvaluatedKey?.queueOrder || null,
  };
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
  const caseOperation = changes?.review
    ? {
        Update: {
          ...condition,
          UpdateExpression: 'SET #review = :review, #revision = :next',
          ExpressionAttributeNames: { ...condition.ExpressionAttributeNames, '#review': 'review' },
          ExpressionAttributeValues: {
            ...condition.ExpressionAttributeValues,
            ':review': changes.review,
            ':next': item.revision + 1,
          },
        },
      }
    : changes
      ? {
          Update: {
            ...condition,
            UpdateExpression:
              'SET #status = :status, assignedTo = :assignedTo, updatedAt = :updatedAt, #revision = :next',
            ExpressionAttributeNames: {
              ...condition.ExpressionAttributeNames,
              '#status': 'status',
            },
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
