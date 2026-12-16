const sockets = new Map();

function register(connectionId, socket) {
  sockets.set(connectionId, socket);
  socket.once('close', () => sockets.delete(connectionId));
}

function send(connectionId, data) {
  const socket = sockets.get(connectionId);
  if (socket && socket.readyState === socket.OPEN) socket.send(data);
}

module.exports = { register, send };
