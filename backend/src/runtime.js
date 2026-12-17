const { GetParameterCommand, SSMClient } = require('@aws-sdk/client-ssm');

const runtimeNames = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'GEMINI_API_KEY',
  'EMAIL_USER',
  'EMAIL_PASS',
  'CONFIDENTIAL_REPORTS_ENABLED',
  'CONFIDENTIAL_REPORTS_REVIEWERS',
  'CONFIDENTIAL_REPORTS_HOURS',
  'CONFIDENTIAL_REPORTS_RETENTION_DAYS',
];
let initialization;

async function loadRuntimeSettings() {
  const name = process.env.HALO_RUNTIME_PARAMETER;
  if (!name) return;

  const client = new SSMClient();
  const { Parameter } = await client.send(
    new GetParameterCommand({ Name: name, WithDecryption: true }),
  );
  const settings = JSON.parse(Parameter?.Value ?? '{}');
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    if (typeof settings[key] !== 'string' || settings[key].length < 32) {
      throw new Error('Missing or invalid signing secret in runtime configuration');
    }
  }
  for (const key of runtimeNames) {
    if (typeof settings[key] === 'string') process.env[key] = settings[key];
  }
}

function withRuntime(loadHandler) {
  return async (...args) => {
    initialization ??= loadRuntimeSettings().catch((error) => {
      initialization = undefined;
      throw error;
    });
    await initialization;
    return loadHandler()(...args);
  };
}

exports.api = withRuntime(() => require('./lambda').handler);
exports.connect = withRuntime(() => require('./websocket/connect').handler);
exports.disconnect = withRuntime(() => require('./websocket/disconnect').handler);
exports.message = withRuntime(() => require('./websocket/handleMessage').handler);
