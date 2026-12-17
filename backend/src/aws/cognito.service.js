const {
  SignUpCommand,
  InitiateAuthCommand,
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
 * Servicio preparado para integración futura con Amazon Cognito.
 * Activar con USE_COGNITO=true en variables de entorno.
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

  async signUp({ email, password, name, role, autoConfirm = true }) {
    this.ensureConfigured();
    try {
      const result = await this.client.send(
        new SignUpCommand({
          ClientId: this.clientId,
          Username: email,
          Password: password,
          UserAttributes: [
            { Name: 'email', Value: email },
            { Name: 'name', Value: name },
            { Name: 'custom:role', Value: role },
          ],
        }),
      );

      if (!autoConfirm) return result;
      // Compatibilidad con el registro web existente.
      const { AdminConfirmSignUpCommand, AdminUpdateUserAttributesCommand } = require('@aws-sdk/client-cognito-identity-provider');
      
      await this.client.send(
        new AdminConfirmSignUpCommand({
          UserPoolId: this.userPoolId,
          Username: email,
        })
      );

      // Auto-verificar el correo para que funcione el Forgot Password
      await this.client.send(
        new AdminUpdateUserAttributesCommand({
          UserPoolId: this.userPoolId,
          Username: email,
          UserAttributes: [
            { Name: 'email_verified', Value: 'true' }
          ]
        })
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
          AuthFlow: 'ADMIN_NO_SRP_AUTH',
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
