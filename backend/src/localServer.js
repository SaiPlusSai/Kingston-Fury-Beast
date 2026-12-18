const { randomUUID } = require('node:crypto');
const { createServer } = require('node:http');
const { WebSocketServer } = require('ws');

const app = require('./app');
const { env } = require('./config/env');
const { handler: connect } = require('./websocket/connect');
const { handler: disconnect } = require('./websocket/disconnect');
const { handler: message } = require('./websocket/handleMessage');
const { register } = require('./websocket/localTransport');

function createLocalServer() {
  if (process.env.HALO_LOCAL !== '1')
    throw new Error('Usa run-local.ps1 para iniciar el servidor local.');
  const server = createServer(app);
  const websocket = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  server.on('upgrade', (request, socket, head) => {
    socket.on('error', () => socket.destroy());
    const url = new URL(request.url, 'http://localhost');
    if (
      url.pathname !== '/ws' ||
      (request.headers.origin && !env.corsOrigins.includes(request.headers.origin))
    ) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    const event = {
      requestContext: { connectionId: randomUUID(), requestId: randomUUID() },
      headers: request.headers,
      queryStringParameters: Object.fromEntries(url.searchParams),
    };
    void (async () => {
      const result = await connect(event);
      if (result.statusCode !== 200) {
        socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
        return;
      }
      if (socket.destroyed) {
        await disconnect(event);
        return;
      }
      websocket.handleUpgrade(request, socket, head, (client) => {
        register(event.requestContext.connectionId, client);
        client.on('error', () => client.terminate());
        let pending = Promise.resolve();
        client.on('message', (body, binary) => {
          if (binary) return client.close(1003);
          pending = pending
            .then(async () => {
              if (client.readyState !== client.OPEN) return;
              const result = await message({ ...event, body: body.toString() });
              if (result.statusCode === 401) client.close(1008);
              if (result.statusCode >= 500) client.close(1011);
            })
            .catch(() => client.close(1011));
        });
        client.once('close', () => void disconnect(event));
      });
    })().catch(() => socket.destroy());
  });
  return server;
}

if (require.main === module) {
  createLocalServer().listen(env.port, process.env.HALO_BIND_HOST || '127.0.0.1', () => {
    console.log(`HALO API y WebSocket escuchando en el puerto ${env.port}`);
  });
}

module.exports = createLocalServer;
