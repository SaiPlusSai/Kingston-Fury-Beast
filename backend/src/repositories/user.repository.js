const BaseRepository = require('./base.repository');
const { tableNames } = require('../config/database');

class UserRepository extends BaseRepository {
  constructor() {
    super(tableNames.users);
  }

  async findById(userId) {
    return this.findByIdKey('userId', userId);
  }

  async findByIdKey(idKey, idValue) {
    return super.findById(idKey, idValue);
  }

  async findByEmail(email) {
    const normalizedEmail = email.toLowerCase();
    const dynamo = require('../aws/dynamodb.service');
    let localEndpoint = false;
    try {
      const host = new URL(process.env.DYNAMODB_ENDPOINT || '').hostname;
      localEndpoint = ['localhost', '127.0.0.1', '[::1]', 'localstack'].includes(host);
    } catch {
      // No local DynamoDB endpoint is configured.
    }
    const local = process.env.NODE_ENV !== 'production' && localEndpoint;
    if (!local || !this.localEmailScanUntil || Date.now() >= this.localEmailScanUntil) {
      try {
        const items = await dynamo.query(this.tableName, {
          IndexName: 'GSI_Email',
          KeyConditionExpression: 'email = :email',
          ExpressionAttributeValues: { ':email': normalizedEmail },
        });
        return items[0] || null;
      } catch (error) {
        if (!local) throw error;
        // LocalStack can retain a broken GSI after restoring its volume.
        this.localEmailScanUntil = Date.now() + 60000;
      }
    }
    const users = await dynamo.scanAll(this.tableName);
    return users.find((user) => user.email?.toLowerCase() === normalizedEmail) || null;
  }

  async create(user) {
    return this.save(user);
  }

  async update(userId, updates) {
    const existing = await this.findById(userId);
    if (!existing) return null;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    return this.save(updated);
  }

  async upsertPushToken(userId, { pushToken, platform, deviceId = null }) {
    const existing = await this.findById(userId);
    if (!existing) return null;

    // Detach the same physical device pushToken from other accounts to prevent cross-account alerts
    try {
      const allUsers = await this.findAll();
      const othersWithToken = allUsers.filter(
        (u) =>
          u.userId !== userId &&
          Array.isArray(u.pushTokens) &&
          u.pushTokens.some((entry) => entry.pushToken === pushToken),
      );
      await Promise.all(
        othersWithToken.map((other) =>
          this.update(other.userId, {
            pushTokens: other.pushTokens.filter((entry) => entry.pushToken !== pushToken),
          }),
        ),
      );
    } catch {
      // Best-effort cross-account cleanup; registration for current user must still proceed
    }

    const currentTokens = Array.isArray(existing.pushTokens) ? existing.pushTokens : [];
    const filtered = currentTokens.filter((entry) => {
      if (entry.pushToken === pushToken) return false;
      if (deviceId && entry.deviceId && entry.deviceId === deviceId) return false;
      return true;
    });

    const nextTokens = [
      ...filtered,
      {
        pushToken,
        platform,
        deviceId: deviceId || null,
        updatedAt: new Date().toISOString(),
      },
    ];

    return this.update(userId, { pushTokens: nextTokens });
  }

  async removePushToken(userId, { pushToken, deviceId } = {}) {
    const existing = await this.findById(userId);
    if (!existing) return null;

    const currentTokens = Array.isArray(existing.pushTokens) ? existing.pushTokens : [];
    if (currentTokens.length === 0) return existing;

    const nextTokens = currentTokens.filter((entry) => {
      if (pushToken && entry.pushToken === pushToken) return false;
      if (deviceId && entry.deviceId === deviceId) return false;
      return true;
    });

    if (nextTokens.length === currentTokens.length) return existing;
    return this.update(userId, { pushTokens: nextTokens });
  }
}

module.exports = new UserRepository();
