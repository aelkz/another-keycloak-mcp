/**
 * Keycloak Admin Client service wrapper
 */

import KcAdminClient from '@keycloak/keycloak-admin-client';
import type { ServerConfig } from '../types/index.js';
import { logger } from '../utils/logger.js';
import { ERROR_MESSAGES, SUPPORTED_KEYCLOAK_VERSION } from '../common/constants.js';

/**
 * Keycloak service class
 */
export class KeycloakService {
  private client: KcAdminClient;
  private config: ServerConfig;
  private authenticated: boolean = false;
  private tokenExpiresAt: number = 0;

  constructor(config: ServerConfig) {
    this.config = config;
    this.client = new KcAdminClient({
      baseUrl: config.keycloak.url,
      realmName: config.keycloak.realm,
    });
  }

  /**
   * Authenticate with Keycloak
   */
  async authenticate(): Promise<void> {
    try {
      logger.debug('Authenticating with Keycloak...');

      // Prioritize client credentials (recommended for service accounts)
      // Fall back to username/password if client credentials not available
      if (this.config.keycloak.clientId && this.config.keycloak.clientSecret) {
        logger.debug(`Using client credentials authentication with client: ${this.config.keycloak.clientId}`);
        await this.client.auth({
          grantType: 'client_credentials',
          clientId: this.config.keycloak.clientId,
          clientSecret: this.config.keycloak.clientSecret,
        });
      } else if (this.config.keycloak.adminUsername && this.config.keycloak.adminPassword) {
        logger.debug(`Using username/password authentication for user: ${this.config.keycloak.adminUsername}`);
        await this.client.auth({
          username: this.config.keycloak.adminUsername,
          password: this.config.keycloak.adminPassword,
          grantType: 'password',
          clientId: this.config.keycloak.clientId || 'admin-cli',
        });
      } else {
        throw new Error('No valid credentials provided. Set either KEYCLOAK_CLIENT_ID + KEYCLOAK_CLIENT_SECRET or KEYCLOAK_ADMIN_USERNAME + KEYCLOAK_ADMIN_PASSWORD');
      }

      this.authenticated = true;

      // Calculate token expiration time (refresh 30 seconds before it expires)
      // The Keycloak admin client stores the token internally
      const accessToken = this.client.accessToken;
      if (accessToken) {
        try {
          // Decode JWT to get expiration (simple base64 decode of payload)
          const payload = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64').toString());
          if (payload.exp) {
            // Set expiration 30 seconds early to be safe
            this.tokenExpiresAt = (payload.exp * 1000) - 30000;
            logger.debug(`Token expires at: ${new Date(this.tokenExpiresAt).toISOString()}`);
          }
        } catch (e) {
          // If we can't decode the token, refresh every 5 minutes to be safe
          this.tokenExpiresAt = Date.now() + (5 * 60 * 1000);
          logger.debug('Could not decode token, will refresh every 5 minutes');
        }
      }

      logger.info('Successfully authenticated with Keycloak');
    } catch (error) {
      logger.error('Failed to authenticate with Keycloak', error);
      throw new Error(`${ERROR_MESSAGES.KEYCLOAK_AUTH}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Test connection to Keycloak
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.authenticate();
      // Try to get server info as a connectivity test
      await this.client.serverInfo.find();
      logger.info('Keycloak connection test successful');
      return true;
    } catch (error) {
      logger.error('Keycloak connection test failed', error);
      return false;
    }
  }

  /**
   * Ensure client is authenticated
   * Re-authenticates if token has expired or is about to expire
   */
  async ensureAuthenticated(): Promise<void> {
    const now = Date.now();
    const tokenExpired = this.tokenExpiresAt > 0 && now >= this.tokenExpiresAt;

    if (!this.authenticated || tokenExpired) {
      if (tokenExpired) {
        logger.debug('Token expired, re-authenticating...');
      }
      await this.authenticate();
    }
  }

  /**
   * Get the admin client instance
   */
  getClient(): KcAdminClient {
    return this.client;
  }

  /**
   * Set the realm for operations
   */
  setRealm(realm: string): void {
    this.client.setConfig({ realmName: realm });
  }

  /**
   * Get current realm
   */
  getCurrentRealm(): string {
    return this.config.keycloak.realm;
  }

  /**
   * Get server version info
   */
  async getServerInfo(): Promise<any> {
    await this.ensureAuthenticated();
    return this.client.serverInfo.find();
  }

  /**
   * Log server version and compatibility
   */
  async logServerVersion(): Promise<void> {
    try {
      const serverInfo = await this.getServerInfo();
      const version = serverInfo.systemInfo?.version || 'unknown';

      logger.info(`Connected to Keycloak version: ${version}`);
      logger.info(`Supported Keycloak version: ${SUPPORTED_KEYCLOAK_VERSION}`);

      if (version !== SUPPORTED_KEYCLOAK_VERSION && version !== 'unknown') {
        logger.warn(
          `Version mismatch: This server is tested with Keycloak ${SUPPORTED_KEYCLOAK_VERSION}, ` +
          `but you are running ${version}. Some features may not work as expected.`
        );
      }
    } catch (error) {
      logger.warn('Could not retrieve Keycloak server version');
    }
  }
}

/**
 * Create a Keycloak service instance
 */
export function createKeycloakService(config: ServerConfig): KeycloakService {
  return new KeycloakService(config);
}
