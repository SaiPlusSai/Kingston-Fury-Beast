const { QueryCommand } = require('@aws-sdk/lib-dynamodb');
const { PostToConnectionCommand } = require('@aws-sdk/client-apigatewaymanagementapi');
const { getDynamoDbDocClient, getApiGatewayManagementApiClient } = require('../aws/clients');
const { env } = require('../config/env');
const userRepository = require('../repositories/user.repository');
const { EXPO_PUSH_TOKEN_REGEX } = require('../validators/user.validator');

const EXPO_PUSH_API_URL = process.env.EXPO_PUSH_API_URL || 'https://exp.host/--/api/v2/push/send';
const REPORT_UPDATES_CHANNEL_ID = 'halo-report-updates';

/**
 * Send remote push notifications via Expo Push Service for registered mobile devices.
 */
async function sendExpoPushToUser(
  userId,
  { title, body, channelId = REPORT_UPDATES_CHANNEL_ID, data = {} },
) {
  if (!userId || typeof fetch !== 'function') return { sent: 0 };

  try {
    const user = await userRepository.findById(userId);
    const entries = Array.isArray(user?.pushTokens) ? user.pushTokens : [];
    const validEntries = entries.filter((item) => EXPO_PUSH_TOKEN_REGEX.test(item?.pushToken || ''));
    if (validEntries.length === 0) return { sent: 0 };

    const messages = validEntries.map((item) => ({
      to: item.pushToken,
      title,
      body,
      sound: 'default',
      priority: 'high',
      channelId,
      data,
    }));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    let response;
    try {
      response = await fetch(EXPO_PUSH_API_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response?.ok) {
      return { sent: 0, status: response?.status };
    }

    const result = await response.json().catch(() => null);
    const tickets = Array.isArray(result?.data) ? result.data : [];
    for (let index = 0; index < tickets.length; index += 1) {
      const ticket = tickets[index];
      const entry = validEntries[index];
      if (
        ticket?.status === 'error' &&
        ticket?.details?.error === 'DeviceNotRegistered' &&
        entry?.pushToken
      ) {
        await userRepository.removePushToken(userId, { pushToken: entry.pushToken }).catch(() => undefined);
      }
    }

    return { sent: validEntries.length };
  } catch (error) {
    console.warn(`[pushNotificationService] Could not send Expo push to user ${userId}:`, error.message);
    return { sent: 0 };
  }
}

/**
 * Broadcast proactive WebSocket and Expo Push notification to user when report status changes.
 */
async function notifyUserReportStatus(userId, report) {
  if (!userId || !report) return;

  const reportId = String(report.reportId || report.id || '');
  const messageText = `🔔 Tu reporte de "${report.category || 'incidente'}" ha cambiado a estado: ${report.status}.`;
  const connectionsTable =
    env.dynamodb.websocketConnectionsTable || env.dynamodb.webSocketConnectionsTable;

  // 1. WebSocket proactive broadcast for active sessions
  try {
    const docClient = getDynamoDbDocClient();
    const result = await docClient.send(
      new QueryCommand({
        TableName: connectionsTable,
        IndexName: 'UserIdIndex',
        KeyConditionExpression: 'userId = :uid',
        ExpressionAttributeValues: { ':uid': userId },
      }),
    );

    const connections = result.Items || [];
    if (connections.length > 0) {
      const payload = JSON.stringify({
        type: 'notification',
        event: 'REPORT_STATUS_UPDATED',
        data: {
          reportId,
          category: report.category,
          title: report.title,
          status: report.status,
          updatedAt: report.updatedAt || new Date().toISOString(),
          message: messageText,
        },
      });

      const apigw = getApiGatewayManagementApiClient();
      await Promise.allSettled(
        connections.map((conn) =>
          apigw.send(
            new PostToConnectionCommand({
              ConnectionId: conn.connectionId,
              Data: Buffer.from(payload),
            }),
          ),
        ),
      );
    }
  } catch (error) {
    console.warn(`[pushNotificationService] Could not send WebSocket notification to user ${userId}:`, error.message);
  }

  // 2. Expo Push notification for background / killed mobile sessions
  await sendExpoPushToUser(userId, {
    title: `Actualización de reporte ${reportId}`,
    body: messageText,
    channelId: REPORT_UPDATES_CHANNEL_ID,
    data: {
      event: 'REPORT_STATUS_UPDATED',
      type: 'REPORT_STATUS_UPDATED',
      reportId,
      status: report.status,
      category: report.category,
      url: `com.kingstonfurybeast.halo://reports/${encodeURIComponent(reportId)}`,
    },
  });
}

module.exports = {
  notifyUserReportStatus,
  sendExpoPushToUser,
  REPORT_UPDATES_CHANNEL_ID,
};
