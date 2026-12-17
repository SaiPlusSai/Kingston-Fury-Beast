const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand } = require('@aws-sdk/lib-dynamodb');
const { comparePassword } = require('../utils/password');

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 2 }));

exports.handler = async (event) => {
  if (event.triggerSource !== 'UserMigration_Authentication' || !event.request?.password) {
    throw new Error('Legacy sign-in required');
  }

  const email = event.userName.toLowerCase();
  const result = await dynamo.send(
    new QueryCommand({
      TableName: process.env.DYNAMODB_TABLE_USERS,
      IndexName: 'GSI_Email',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email },
      ProjectionExpression: '#name, #password, isActive',
      ExpressionAttributeNames: { '#name': 'name', '#password': 'password' },
      Limit: 2,
    }),
  );

  const [user] = result.Items || [];
  if (
    result.Items?.length !== 1 ||
    !user.isActive ||
    !user.password ||
    !(await comparePassword(event.request.password, user.password))
  ) {
    throw new Error('Invalid credentials');
  }

  // A legacy sign-in proves password ownership. Cognito must verify the mailbox separately.
  event.response = {
    userAttributes: { email, name: user.name, email_verified: 'false' },
    finalUserStatus: 'CONFIRMED',
    messageAction: 'SUPPRESS',
    forceAliasCreation: false,
  };
  return event;
};
