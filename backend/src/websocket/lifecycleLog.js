function logWebsocketEvent(event, name, status) {
  const { connectionId, requestId } = event?.requestContext ?? {};
  console.info(JSON.stringify({ event: name, status, connectionId, requestId }));
}

module.exports = logWebsocketEvent;
