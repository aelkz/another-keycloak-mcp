/**
 * User management tools
 */

import type { KeycloakService } from '../services/keycloak.js';
import type { ServerConfig, EnhancedUserRepresentation } from '../types/index.js';
import { logger } from '../utils/logger.js';
import {
  checkOperationSafety,
  checkUserDeletionSafety,
  checkPasswordResetSafety,
  logSafetyCheck,
  createBlockedOperationError,
} from '../utils/safety.js';
import {
  searchUserSchema,
  getUserDetailsSchema,
  checkMultipleAccountsSchema,
  checkUserIdpBrokerLinkSchema,
  getUserIdpLinksSchema,
  listUserAttributesSchema,
  listUserSessionsSchema,
  createUserSchema,
  updateUserSchema,
  deleteUserSchema,
  resetPasswordSchema,
  toggleUserStatusSchema,
  listUsersSchema,
} from '../schemas/index.js';

/**
 * Search for users with multiple criteria
 */
export async function searchUser(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = searchUserSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Searching for users in realm: ${validated.realm}`);

  const client = keycloak.getClient();
  const users = await client.users.find({
    username: validated.username,
    email: validated.email,
    firstName: validated.firstName,
    lastName: validated.lastName,
    exact: validated.exact,
    max: validated.max,
  });

  logger.info(`Found ${users.length} users`);

  return {
    count: users.length,
    users: users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      enabled: u.enabled,
      emailVerified: u.emailVerified,
      createdTimestamp: u.createdTimestamp,
    })),
  };
}

/**
 * Get detailed user information
 */
export async function getUserDetails(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<EnhancedUserRepresentation> {
  const validated = getUserDetailsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting details for user: ${validated.userId}`);

  const client = keycloak.getClient();
  const user = await client.users.findOne({ id: validated.userId });

  if (!user) {
    throw new Error(`User not found: ${validated.userId}`);
  }

  const result: EnhancedUserRepresentation = {
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    enabled: user.enabled,
    emailVerified: user.emailVerified,
    createdTimestamp: user.createdTimestamp,
  };

  // Include attributes if requested
  if (validated.includeAttributes && user.attributes) {
    result.attributes = user.attributes;
  }

  // Include groups if requested
  if (validated.includeGroups) {
    const groups = await client.users.listGroups({ id: validated.userId });
    result.groups = groups.map(g => g.path || g.name || '');
  }

  // Include IDP links if requested
  if (validated.includeIdpLinks) {
    const idpLinks = await client.users.listFederatedIdentities({ id: validated.userId });
    result.federatedIdentities = idpLinks;
  }

  return result;
}

/**
 * Check for multiple accounts with the same email address
 */
export async function checkMultipleAccounts(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = checkMultipleAccountsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Checking for multiple accounts with email: ${validated.email}`);

  const client = keycloak.getClient();
  const users = await client.users.find({
    email: validated.email,
    exact: true,
  });

  const hasMultipleAccounts = users.length > 1;

  return {
    email: validated.email,
    hasMultipleAccounts,
    count: users.length,
    users: users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      enabled: u.enabled,
      createdTimestamp: u.createdTimestamp,
    })),
  };
}

/**
 * Check if a user account is linked to an Identity Provider (broker link)
 */
export async function checkUserIdpBrokerLink(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = checkUserIdpBrokerLinkSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Checking IDP broker links for user: ${validated.userId}`);

  const client = keycloak.getClient();
  const idpLinks = await client.users.listFederatedIdentities({ id: validated.userId });

  // Filter by specific IDP if provided
  const filteredLinks = validated.identityProvider
    ? idpLinks.filter(link => link.identityProvider === validated.identityProvider)
    : idpLinks;

  const isLinked = filteredLinks.length > 0;

  return {
    userId: validated.userId,
    isLinked,
    identityProvider: validated.identityProvider,
    count: filteredLinks.length,
    links: filteredLinks.map(link => ({
      identityProvider: link.identityProvider,
      userId: link.userId,
      userName: link.userName,
    })),
  };
}

/**
 * Get user's identity provider links
 */
export async function getUserIdpLinks(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getUserIdpLinksSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting IDP links for user: ${validated.userId}`);

  const client = keycloak.getClient();
  const idpLinks = await client.users.listFederatedIdentities({ id: validated.userId });

  return {
    userId: validated.userId,
    count: idpLinks.length,
    identityProviders: idpLinks,
  };
}

/**
 * List all user attributes
 */
export async function listUserAttributes(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listUserAttributesSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting attributes for user: ${validated.userId}`);

  const client = keycloak.getClient();
  const user = await client.users.findOne({ id: validated.userId });

  if (!user) {
    throw new Error(`User not found: ${validated.userId}`);
  }

  return {
    userId: validated.userId,
    attributes: user.attributes || {},
  };
}

/**
 * List user sessions
 */
export async function listUserSessions(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listUserSessionsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting sessions for user: ${validated.userId}`);

  const client = keycloak.getClient();
  const sessions = await client.users.listSessions({ id: validated.userId });

  return {
    userId: validated.userId,
    count: sessions.length,
    sessions,
  };
}

/**
 * Create a new user
 */
export async function createUser(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = createUserSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'create', 'create-user');
  logSafetyCheck('create-user', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Creating user: ${validated.username} in realm: ${validated.realm}`);

  const client = keycloak.getClient();

  const userRepresentation: any = {
    username: validated.username,
    email: validated.email,
    firstName: validated.firstName,
    lastName: validated.lastName,
    enabled: validated.enabled,
    emailVerified: validated.emailVerified,
    attributes: validated.attributes,
  };

  const result = await client.users.create(userRepresentation);

  // Set temporary password if provided
  if (validated.temporaryPassword && result.id) {
    await client.users.resetPassword({
      id: result.id,
      credential: {
        temporary: true,
        type: 'password',
        value: validated.temporaryPassword,
      },
    });
  }

  logger.info(`User created successfully: ${result.id}`);

  return {
    success: true,
    userId: result.id,
    username: validated.username,
    warnings: safetyResult.warnings,
  };
}

/**
 * Update an existing user
 */
export async function updateUser(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = updateUserSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'update-user');
  logSafetyCheck('update-user', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Updating user: ${validated.userId}`);

  const client = keycloak.getClient();

  const updateData: any = {};
  if (validated.username) updateData.username = validated.username;
  if (validated.email) updateData.email = validated.email;
  if (validated.firstName) updateData.firstName = validated.firstName;
  if (validated.lastName) updateData.lastName = validated.lastName;
  if (validated.enabled !== undefined) updateData.enabled = validated.enabled;
  if (validated.emailVerified !== undefined) updateData.emailVerified = validated.emailVerified;
  if (validated.attributes) updateData.attributes = validated.attributes;

  await client.users.update({ id: validated.userId }, updateData);

  logger.info(`User updated successfully: ${validated.userId}`);

  return {
    success: true,
    userId: validated.userId,
    warnings: safetyResult.warnings,
  };
}

/**
 * Delete a user
 */
export async function deleteUser(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = deleteUserSchema.parse(params);

  // Safety check
  const safetyResult = checkUserDeletionSafety(config);
  logSafetyCheck('delete-user', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.warn(`Deleting user: ${validated.userId}`);

  const client = keycloak.getClient();
  await client.users.del({ id: validated.userId });

  logger.info(`User deleted successfully: ${validated.userId}`);

  return {
    success: true,
    userId: validated.userId,
    warnings: safetyResult.warnings,
  };
}

/**
 * Reset user password
 */
export async function resetPassword(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = resetPasswordSchema.parse(params);

  // Safety check
  const safetyResult = checkPasswordResetSafety(config);
  logSafetyCheck('reset-password', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Resetting password for user: ${validated.userId}`);

  const client = keycloak.getClient();
  await client.users.resetPassword({
    id: validated.userId,
    credential: {
      temporary: validated.temporary,
      type: 'password',
      value: validated.password,
    },
  });

  logger.info(`Password reset successfully for user: ${validated.userId}`);

  return {
    success: true,
    userId: validated.userId,
    temporary: validated.temporary,
    warnings: safetyResult.warnings,
  };
}

/**
 * Enable or disable a user
 */
export async function toggleUserStatus(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = toggleUserStatusSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'toggle-user-status');
  logSafetyCheck('toggle-user-status', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  const action = validated.enabled ? 'Enabling' : 'Disabling';
  logger.info(`${action} user: ${validated.userId}`);

  const client = keycloak.getClient();
  await client.users.update(
    { id: validated.userId },
    { enabled: validated.enabled }
  );

  logger.info(`User ${validated.enabled ? 'enabled' : 'disabled'} successfully: ${validated.userId}`);

  return {
    success: true,
    userId: validated.userId,
    enabled: validated.enabled,
    warnings: safetyResult.warnings,
  };
}

/**
 * List users in a realm
 */
export async function listUsers(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listUsersSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing users in realm: ${validated.realm}`);

  const client = keycloak.getClient();
  const users = await client.users.find({
    max: validated.max,
    first: validated.first,
  });

  logger.info(`Found ${users.length} users`);

  return {
    count: users.length,
    first: validated.first,
    max: validated.max,
    users: users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      enabled: u.enabled,
      emailVerified: u.emailVerified,
    })),
  };
}
