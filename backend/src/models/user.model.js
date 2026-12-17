const toPublicUser = (user) => {
  if (!user) return null;
  const publicUser = { ...user };
  for (const field of ['password', 'refreshToken', 'passwordResetToken', 'pushTokens',
    'verificationHash', 'verificationExpiresAt']) delete publicUser[field];
  const { pushTokens } = user;
  
  if (publicUser.trustScore === undefined) {
    publicUser.trustScore = 50;
  }

  publicUser.pushNotificationsEnabled = Array.isArray(pushTokens) && pushTokens.length > 0;
  
  return publicUser;
};

const createUserEntity = ({
  userId,
  email,
  password,
  name,
  role,
  phone = null,
  residenceZone = null,
  avatarKey = null,
  avatarUrl = null,
  isActive = true,
  trustScore = 50,
  pushTokens = [],
  createdAt,
  updatedAt,
}) => ({
  userId,
  email: email.toLowerCase(),
  password,
  name,
  role,
  phone,
  residenceZone,
  avatarKey,
  avatarUrl,
  isActive,
  trustScore,
  pushTokens,
  createdAt,
  updatedAt,
});

module.exports = {
  toPublicUser,
  createUserEntity,
};
