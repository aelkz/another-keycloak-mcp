/**
 * Configuration management
 */

import { config as loadEnv } from 'dotenv';
import type { ServerConfig, OperationMode, TransportType, LogLevel } from '../types/index.js';
import { DEFAULTS } from '../common/constants.js';

// Load environment variables from .env file
loadEnv();

/**
 * Parse boolean from environment variable
 */
function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true' || value === '1';
}

/**
 * Parse operation mode from environment variable
 */
function parseOperationMode(value: string | undefined): OperationMode {
  if (value === 'production') return 'production';
  return 'development';
}

/**
 * Parse transport type from environment variable
 */
function parseTransportType(value: string | undefined): TransportType {
  if (value === 'http') return 'http';
  return 'stdio';
}

/**
 * Parse log level from environment variable
 */
function parseLogLevel(value: string | undefined): LogLevel {
  const level = value?.toLowerCase();
  if (level === 'error' || level === 'warn' || level === 'info' || level === 'debug') {
    return level;
  }
  return DEFAULTS.LOG_LEVEL;
}

/**
 * Validate required configuration
 */
function validateConfig(config: ServerConfig): void {
  const errors: string[] = [];

  if (!config.keycloak.url) {
    errors.push('KEYCLOAK_URL is required');
  }

  if (!config.keycloak.realm) {
    errors.push('KEYCLOAK_REALM is required');
  }

  // Must have either username/password or client credentials
  const hasUserCredentials = config.keycloak.adminUsername && config.keycloak.adminPassword;
  const hasClientCredentials = config.keycloak.clientId && config.keycloak.clientSecret;

  if (!hasUserCredentials && !hasClientCredentials) {
    errors.push('Either admin username/password or client credentials must be provided');
  }

  if (config.transport === 'http' && !config.http) {
    errors.push('HTTP configuration is required when using http transport');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

/**
 * Load server configuration from environment variables
 */
export function loadConfig(): ServerConfig {
  const transport = parseTransportType(process.env.TRANSPORT);

  const config: ServerConfig = {
    keycloak: {
      url: process.env.KEYCLOAK_URL || DEFAULTS.KEYCLOAK_URL,
      realm: process.env.KEYCLOAK_REALM || DEFAULTS.KEYCLOAK_REALM,
      adminUsername: process.env.KEYCLOAK_ADMIN_USERNAME,
      adminPassword: process.env.KEYCLOAK_ADMIN_PASSWORD,
      clientId: process.env.KEYCLOAK_CLIENT_ID,
      clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
    },
    operationMode: parseOperationMode(process.env.OPERATION_MODE),
    readOnlyMode: parseBoolean(process.env.READ_ONLY_MODE, DEFAULTS.READ_ONLY_MODE),
    transport,
    logging: {
      level: parseLogLevel(process.env.LOG_LEVEL),
    },
  };

  // Add HTTP config if using http transport
  if (transport === 'http') {
    config.http = {
      port: parseInt(process.env.HTTP_PORT || String(DEFAULTS.HTTP_PORT), 10),
      host: process.env.HTTP_HOST || DEFAULTS.HTTP_HOST,
    };
  }

  validateConfig(config);

  return config;
}

/**
 * Get configuration summary (safe for logging - no secrets)
 */
export function getConfigSummary(config: ServerConfig): Record<string, any> {
  return {
    keycloak: {
      url: config.keycloak.url,
      realm: config.keycloak.realm,
      authMethod: config.keycloak.adminUsername ? 'username/password' : 'client credentials',
    },
    operationMode: config.operationMode,
    readOnlyMode: config.readOnlyMode,
    transport: config.transport,
    http: config.http ? {
      port: config.http.port,
      host: config.http.host,
    } : undefined,
    logging: config.logging,
  };
}
