/**
 * Application constants
 */

export const APP_NAME = 'AKC-MCP';
export const APP_VERSION = '0.1.0';
export const APP_DESCRIPTION = 'Another Keycloak MCP - Advanced Keycloak IAM Management';

/**
 * Supported Keycloak version
 */
export const SUPPORTED_KEYCLOAK_VERSION = '26.4.5';

/**
 * Default configuration values
 */
export const DEFAULTS = {
  KEYCLOAK_URL: 'http://localhost:8082/auth', // Default for legacy Keycloak; use http://localhost:8082 for KC >= 17
  KEYCLOAK_REALM: 'my-realm',
  KEYCLOAK_ADMIN_USERNAME: '', // Optional - use client credentials instead
  KEYCLOAK_ADMIN_PASSWORD: '', // Optional - use client credentials instead
  KEYCLOAK_CLIENT_ID: 'sso-admin-mcp',
  KEYCLOAK_CLIENT_SECRET: 'test12345',
  OPERATION_MODE: 'development' as const,
  READ_ONLY_MODE: false,
  TRANSPORT: 'stdio' as const,
  HTTP_PORT: 3000,
  HTTP_HOST: '0.0.0.0', // For HTTP server binding (when TRANSPORT=http), not for client connections
  LOG_LEVEL: 'info' as const,
} as const;

/**
 * Tool categories
 */
export const TOOL_CATEGORIES = {
  USER_MANAGEMENT: 'user-management',
  GROUP_MANAGEMENT: 'group-management',
  AUTHENTICATION: 'authentication',
  REALM: 'realm',
} as const;

/**
 * Operation type classifications
 */
export const OPERATION_TYPES = {
  READ: 'read',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
} as const;

/**
 * Safety warnings
 */
export const SAFETY_WARNINGS = {
  PRODUCTION_WRITE: 'You are about to perform a write operation in PRODUCTION mode.',
  READ_ONLY_VIOLATION: 'This operation is not allowed in READ-ONLY mode.',
  DESTRUCTIVE_OPERATION: 'This is a destructive operation that cannot be undone.',
  USER_DELETION: 'Deleting a user will permanently remove all associated data.',
  PASSWORD_RESET: 'Resetting a password will invalidate the current password.',
  BATCH_OPERATION: 'This operation will affect multiple resources.',
} as const;

/**
 * Error messages
 */
export const ERROR_MESSAGES = {
  KEYCLOAK_CONNECTION: 'Failed to connect to Keycloak server',
  KEYCLOAK_AUTH: 'Failed to authenticate with Keycloak',
  INVALID_CONFIG: 'Invalid configuration',
  READ_ONLY_MODE: 'Operation not allowed in read-only mode',
  USER_NOT_FOUND: 'User not found',
  GROUP_NOT_FOUND: 'Group not found',
  REALM_NOT_FOUND: 'Realm not found',
  INVALID_INPUT: 'Invalid input parameters',
  OPERATION_FAILED: 'Operation failed',
} as const;

/**
 * MCP Server information
 */
export const MCP_SERVER_INFO = {
  name: APP_NAME,
  version: APP_VERSION,
  description: APP_DESCRIPTION,
  protocol: {
    version: '1.0',
  },
} as const;
