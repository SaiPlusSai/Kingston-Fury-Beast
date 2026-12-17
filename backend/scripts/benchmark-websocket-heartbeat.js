// Measures in-process heartbeat handling with API Gateway delivery mocked.
const { performance } = require('node:perf_hooks');
const { ApiGatewayManagementApiClient } = require('@aws-sdk/client-apigatewaymanagementapi');

process.env.HALO_LOCAL = '0';
ApiGatewayManagementApiClient.prototype.send = async () => ({});
const { handler } = require('../src/websocket/handleMessage');

async function main() {
  const event = {
    requestContext: { connectionId: 'benchmark', domainName: 'localhost', stage: 'dev' },
    body: JSON.stringify({ action: 'ping' }),
  };
  const samples = [];
  for (let i = 0; i < 1100; i += 1) {
    const start = performance.now();
    const result = await handler(event);
    const elapsed = performance.now() - start;
    if (result.statusCode !== 200) throw new Error('Heartbeat failed');
    if (i >= 100) samples.push(elapsed);
  }
  samples.sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      samples: samples.length,
      p95Ms: samples[Math.ceil(samples.length * 0.95) - 1],
    }),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
