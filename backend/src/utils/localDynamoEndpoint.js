function isLocalDynamoEndpoint() {
  if (process.env.NODE_ENV === 'production') return false;
  try {
    const host = new URL(process.env.DYNAMODB_ENDPOINT || '').hostname;
    return ['localhost', '127.0.0.1', '[::1]', 'localstack'].includes(host);
  } catch {
    return false;
  }
}

module.exports = { isLocalDynamoEndpoint };
