const { env } = require('./env');

const tableNames = {
  users: env.dynamodb.usersTable,
  reports: env.dynamodb.reportsTable,
  notifications: env.dynamodb.notificationsTable,
  activityLogs: env.dynamodb.activityLogsTable,
  supportMessages: env.dynamodb.supportMessagesTable,
  websocketConnections: env.dynamodb.websocketConnectionsTable,
  chatSessions: env.dynamodb.chatSessionsTable,
  chatFaqs: env.dynamodb.chatFaqsTable,
  confidentialReports: env.dynamodb.confidentialReportsTable,
};

const tableSchemas = {
  confidentialReports: {
    TableName: tableNames.confidentialReports,
    KeySchema: [{ AttributeName: 'recordId', KeyType: 'HASH' }],
    AttributeDefinitions: ['recordId', 'queue', 'queueOrder'].map((AttributeName) => ({
      AttributeName,
      AttributeType: 'S',
    })),
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_ConfidentialQueue',
        KeySchema: [
          { AttributeName: 'queue', KeyType: 'HASH' },
          { AttributeName: 'queueOrder', KeyType: 'RANGE' },
        ],
        Projection: {
          ProjectionType: 'INCLUDE',
          NonKeyAttributes: ['status', 'createdAt', 'updatedAt', 'assignedTo', 'expiresAt'],
        },
      },
    ],
  },
  users: {
    TableName: tableNames.users,
    KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'email', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_Email',
        KeySchema: [{ AttributeName: 'email', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  reports: {
    TableName: tableNames.reports,
    KeySchema: [{ AttributeName: 'reportId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'reportId', AttributeType: 'S' },
      { AttributeName: 'status', AttributeType: 'S' },
      { AttributeName: 'category', AttributeType: 'S' },
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_StatusCreatedAt',
        KeySchema: [
          { AttributeName: 'status', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
      {
        IndexName: 'GSI_CategoryCreatedAt',
        KeySchema: [
          { AttributeName: 'category', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
      {
        IndexName: 'GSI_UserIdCreatedAt',
        KeySchema: [
          { AttributeName: 'userId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  notifications: {
    TableName: tableNames.notifications,
    KeySchema: [{ AttributeName: 'notificationId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'notificationId', AttributeType: 'S' },
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_UserIdCreatedAt',
        KeySchema: [
          { AttributeName: 'userId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  activityLogs: {
    TableName: tableNames.activityLogs,
    KeySchema: [{ AttributeName: 'activityId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'activityId', AttributeType: 'S' },
      { AttributeName: 'entityType', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_EntityTypeCreatedAt',
        KeySchema: [
          { AttributeName: 'entityType', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  supportMessages: {
    TableName: tableNames.supportMessages,
    KeySchema: [{ AttributeName: 'supportMessageId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'supportMessageId', AttributeType: 'S' },
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'status', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_StatusCreatedAt',
        KeySchema: [
          { AttributeName: 'status', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
      {
        IndexName: 'GSI_UserIdCreatedAt',
        KeySchema: [
          { AttributeName: 'userId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  websocketConnections: {
    TableName: tableNames.websocketConnections,
    KeySchema: [{ AttributeName: 'connectionId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'connectionId', AttributeType: 'S' },
      { AttributeName: 'userId', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_UserId',
        KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  chatSessions: {
    TableName: tableNames.chatSessions,
    KeySchema: [{ AttributeName: 'sessionId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'sessionId', AttributeType: 'S' },
      { AttributeName: 'userId', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_UserId',
        KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  chatFaqs: {
    TableName: tableNames.chatFaqs,
    KeySchema: [{ AttributeName: 'faqId', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'faqId', AttributeType: 'S' },
      { AttributeName: 'category', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI_Category',
        KeySchema: [{ AttributeName: 'category', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
};

const globalSecondaryIndexes = {
  reports: tableSchemas.reports.GlobalSecondaryIndexes.map(({ IndexName, KeySchema }) => {
    const partitionKey = KeySchema.find((key) => key.KeyType === 'HASH');
    const sortKey = KeySchema.find((key) => key.KeyType === 'RANGE');
    return {
      IndexName,
      PartitionKey: partitionKey?.AttributeName,
      SortKey: sortKey?.AttributeName,
    };
  }),
  notifications: tableSchemas.notifications.GlobalSecondaryIndexes.map(({ IndexName, KeySchema }) => {
    const partitionKey = KeySchema.find((key) => key.KeyType === 'HASH');
    const sortKey = KeySchema.find((key) => key.KeyType === 'RANGE');
    return {
      IndexName,
      PartitionKey: partitionKey?.AttributeName,
      SortKey: sortKey?.AttributeName,
    };
  }),
  activityLogs: tableSchemas.activityLogs.GlobalSecondaryIndexes.map(({ IndexName, KeySchema }) => {
    const partitionKey = KeySchema.find((key) => key.KeyType === 'HASH');
    const sortKey = KeySchema.find((key) => key.KeyType === 'RANGE');
    return {
      IndexName,
      PartitionKey: partitionKey?.AttributeName,
      SortKey: sortKey?.AttributeName,
    };
  }),
};

const awsInfrastructure = {
  region: env.aws.region,
  dynamodb: {
    endpoint: env.aws.dynamodbEndpoint,
    tables: tableNames,
    schemas: tableSchemas,
    indexes: globalSecondaryIndexes,
  },
  s3: {
    bucketName: env.s3.bucketName,
    profileBucketName: env.s3.profileBucketName,
    presignedUrlExpiresIn: env.s3.presignedUrlExpiresIn,
    maxSizeMb: env.s3.maxSizeMb,
    profileMaxSizeMb: env.s3.profileMaxSizeMb,
  },
  cognito: {
    userPoolId: env.cognito.userPoolId,
    clientId: env.cognito.clientId,
    clientSecret: env.cognito.clientSecret,
    useCognito: env.cognito.useCognito,
  },
  sns: {
    emergencyAlertsTopic: env.sns.emergencyAlertsTopic,
    activityNotificationsTopic: env.sns.activityNotificationsTopic,
  },
  location: {
    mapName: env.location.mapName,
    placeIndex: env.location.placeIndex,
  },
};

/**
 * Configuracion base para clientes AWS SDK v3.
 * Compatible con Lambda, EC2 y desarrollo local.
 */
const getAwsClientConfig = () => {
  const config = {
    region: awsInfrastructure.region,
  };

  if (process.env.AWS_EXECUTION_ENV || process.env.LAMBDA_TASK_ROOT) {
    return config;
  }

  if (env.aws.accessKeyId && env.aws.secretAccessKey) {
    config.credentials = {
      accessKeyId: env.aws.accessKeyId,
      secretAccessKey: env.aws.secretAccessKey,
    };
    if (process.env.AWS_SESSION_TOKEN) {
      config.credentials.sessionToken = process.env.AWS_SESSION_TOKEN;
    }
  }

  return config;
};

const getDynamoDbClientConfig = () => {
  const config = getAwsClientConfig();
  if (awsInfrastructure.dynamodb.endpoint) {
    config.endpoint = awsInfrastructure.dynamodb.endpoint;
  }
  return config;
};

const hasAwsCredentials = () =>
  Boolean(env.aws.accessKeyId && env.aws.secretAccessKey) || !env.isDevelopment;

module.exports = {
  awsInfrastructure,
  tableNames,
  tableSchemas,
  globalSecondaryIndexes,
  getAwsClientConfig,
  getDynamoDbClientConfig,
  hasAwsCredentials,
};


