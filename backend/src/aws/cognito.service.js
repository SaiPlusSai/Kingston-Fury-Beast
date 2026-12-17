const {
  SignUpCommand,
  ForgotPasswordCommand,
  ConfirmForgotPasswordCommand,
  ChangePasswordCommand,
  GlobalSignOutCommand,
  AdminGetUserCommand,
} = require('@aws-sdk/client-cognito-identity-provider');
const { getCognitoClient } = require('./clients');
const { awsInfrastructure } = require('../config/aws');
const { AppError } = require('../errors/AppError');
const { HTTP_STATUS } = require('../constants/httpStatus');
const logger = require('../utils/logger');

/**
 * Integración con Amazon Cognito para autenticación y confirmación de correo.
 */
class CognitoService {
  constructor() {
    this.client = getCognitoClient();
    this.userPoolId = awsInfrastructure.cognito.userPoolId;
    this.clientId = awsInfrastructure.cognito.clientId;
    this.enabled = awsInfrastructure.cognito.useCognito;
  }

  ensureConfigured() {
    if (!this.enabled) {
      throw new AppError('Cognito integration is not enabled', HTTP_STATUS.SERVICE_UNAVAILABLE);
    }
    if (!this.userPoolId || !this.clientId) {
      throw new AppError('Cognito is not configured', HTTP_STATUS.SERVICE_UNAVAILABLE);
    }
  }

  async signUp({ email, password, name, autoConfirm = false }) {
    this.ensureConfigured();
    if (autoConfirm) throw new AppError('Email confirmation is required', HTTP_STATUS.BAD_REQUEST);
    try {
      const result = await this.client.send(
        new SignUpCommand({
          ClientId: this.clientId,
          Username: email,
          Password: password,
          UserAttributes: [
            { Name: 'email', Value: email },
            { Name: 'name', Value: name },
          ],
        }),
      );

      return result;
    } catch (error) {
      logger.error('Cognito signUp failed', { error: error.message });
      throw new AppError(error.message, HTTP_STATUS.BAD_REQUEST, 'AWS_SERVICE_ERROR');
    }
  }

  async confirmSignUp(email, code) {
    this.ensureConfigured();
    const { ConfirmSignUpCommand } = require('@aws-sdk/client-cognito-identity-provider');
    try {
      await this.client.send(new ConfirmSignUpCommand({
        ClientId: this.clientId, Username: email, ConfirmationCode: code,
      }));
    } catch {
      throw new AppError('Código inválido o vencido', HTTP_STATUS.BAD_REQUEST);
    }
  }

  async resendSignUpCode(email) {
    this.ensureConfigured();
    const { ResendConfirmationCodeCommand } = require('@aws-sdk/client-cognito-identity-provider');
    await this.client.send(new ResendConfirmationCodeCommand({ ClientId: this.clientId, Username: email }));
  }

  async signIn({ email, password }) {
    this.ensureConfigured();
    try {
      const { AdminInitiateAuthCommand } = require('@aws-sdk/client-cognito-identity-provider');
      const result = await this.client.send(
        new AdminInitiateAuthCommand({
          UserPoolId: this.userPoolId,
          ClientId: this.clientId,
          AuthFlow: 'ADMIN_USER_PASSWORD_AUTH',
          AuthParameters: {
            USERNAME: email,
            PASSWORD: password,
          },
        }),
      );
      return result.AuthenticationResult;
    } catch (error) {
      logger.error('Cognito signIn failed', { error: error.message });
      throw new AppError(`Cognito Error: ${error.name} - ${error.message}`, HTTP_STATUS.UNAUTHORIZED, 'INVALID_CREDENTIALS');
    }
  }

  async forgotPassword(email) {
    this.ensureConfigured();
    return this.client.send(
      new ForgotPasswordCommand({ ClientId: this.clientId, Username: email }),
    );
  }

  async changePassword({ email, currentPassword, newPassword }) {
    const session = await this.signIn({ email, password: currentPassword });
    if (!session?.AccessToken) {
      throw new AppError('Password change requires an authenticated Cognito session', HTTP_STATUS.UNAUTHORIZED);
    }
    await this.client.send(new ChangePasswordCommand({
      AccessToken: session.AccessToken,
      PreviousPassword: currentPassword,
      ProposedPassword: newPassword,
    }));
  }

  async confirmForgotPassword({ email, code, newPassword }) {
    this.ensureConfigured();
    return this.client.send(
      new ConfirmForgotPasswordCommand({
        ClientId: this.clientId,
        Username: email,
        ConfirmationCode: code,
        Password: newPassword,
      }),
    );
  }

  async signOut(accessToken) {
    this.ensureConfigured();
    return this.client.send(new GlobalSignOutCommand({ AccessToken: accessToken }));
  }

  async getUser(username) {
    this.ensureConfigured();
    return this.client.send(
      new AdminGetUserCommand({ UserPoolId: this.userPoolId, Username: username }),
    );
  }
}

module.exports = new CognitoService();
