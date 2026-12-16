const userRepository = require('../repositories/user.repository');
const { NotFoundError } = require('../errors/AppError');

class UserService {
  async registerPushToken(userId, { pushToken, platform, deviceId }) {
    const user = await userRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new NotFoundError('User not found or inactive');
    }

    const updated = await userRepository.upsertPushToken(userId, {
      pushToken,
      platform,
      deviceId: deviceId || null,
    });

    return {
      registered: true,
      platform,
      deviceId: deviceId || null,
      tokensCount: Array.isArray(updated?.pushTokens) ? updated.pushTokens.length : 1,
    };
  }

  async unregisterPushToken(userId, { pushToken, deviceId }) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const updated = await userRepository.removePushToken(userId, {
      pushToken,
      deviceId,
    });

    return {
      unregistered: true,
      tokensCount: Array.isArray(updated?.pushTokens) ? updated.pushTokens.length : 0,
    };
  }
}

module.exports = new UserService();

