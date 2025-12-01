/**
 * Client scope management tools
 */

import type { KeycloakService } from '../services/keycloak.js';
import type { ServerConfig } from '../types/index.js';
import { logger } from '../utils/logger.js';
import {
  checkOperationSafety,
  logSafetyCheck,
  createBlockedOperationError,
} from '../utils/safety.js';
import {
  listClientScopesSchema,
  getClientScopeSchema,
  createClientScopeSchema,
  updateClientScopeSchema,
  deleteClientScopeSchema,
  assignClientScopeSchema,
  removeClientScopeSchema,
} from '../schemas/index.js';

/**
 * List all client scopes in a realm
 */
export async function listClientScopes(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listClientScopesSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing client scopes in realm: ${validated.realm}`);

  const client = keycloak.getClient();
  const clientScopes = await client.clientScopes.find();

  logger.info(`Found ${clientScopes.length} client scopes`);

  return {
    realm: validated.realm,
    count: clientScopes.length,
    clientScopes: clientScopes.map(cs => ({
      id: cs.id,
      name: cs.name,
      description: cs.description,
      protocol: cs.protocol,
      attributes: cs.attributes,
    })),
  };
}

/**
 * Get client scope details
 */
export async function getClientScope(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getClientScopeSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting client scope: ${validated.scopeId}`);

  const client = keycloak.getClient();
  const clientScope = await client.clientScopes.findOne({ id: validated.scopeId });

  if (!clientScope) {
    throw new Error(`Client scope not found: ${validated.scopeId}`);
  }

  // Get protocol mappers for the scope
  const protocolMappers = await client.clientScopes.listProtocolMappers({
    id: validated.scopeId,
  });

  return {
    ...clientScope,
    protocolMappers,
  };
}

/**
 * Create a new client scope
 */
export async function createClientScope(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = createClientScopeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'create', 'create-client-scope');
  logSafetyCheck('create-client-scope', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Creating client scope: ${validated.name} in realm: ${validated.realm}`);

  const client = keycloak.getClient();

  const clientScopeData: any = {
    name: validated.name,
    description: validated.description,
    protocol: validated.protocol,
    attributes: validated.attributes,
  };

  const result = await client.clientScopes.create(clientScopeData);

  logger.info(`Client scope created successfully: ${result.id}`);

  return {
    success: true,
    scopeId: result.id,
    name: validated.name,
    warnings: safetyResult.warnings,
  };
}

/**
 * Update a client scope
 */
export async function updateClientScope(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = updateClientScopeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'update-client-scope');
  logSafetyCheck('update-client-scope', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Updating client scope: ${validated.scopeId}`);

  const client = keycloak.getClient();

  const updateData: any = {};
  if (validated.name) updateData.name = validated.name;
  if (validated.description !== undefined) updateData.description = validated.description;
  if (validated.attributes) updateData.attributes = validated.attributes;

  await client.clientScopes.update({ id: validated.scopeId }, updateData);

  logger.info(`Client scope updated successfully: ${validated.scopeId}`);

  return {
    success: true,
    scopeId: validated.scopeId,
    warnings: safetyResult.warnings,
  };
}

/**
 * Delete a client scope
 */
export async function deleteClientScope(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = deleteClientScopeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'delete', 'delete-client-scope', true);
  logSafetyCheck('delete-client-scope', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.warn(`Deleting client scope: ${validated.scopeId}`);

  const client = keycloak.getClient();
  await client.clientScopes.del({ id: validated.scopeId });

  logger.info(`Client scope deleted successfully: ${validated.scopeId}`);

  return {
    success: true,
    scopeId: validated.scopeId,
    warnings: safetyResult.warnings,
  };
}

/**
 * Assign client scope to a client
 */
export async function assignClientScope(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = assignClientScopeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'assign-client-scope');
  logSafetyCheck('assign-client-scope', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Assigning client scope ${validated.scopeId} to client ${validated.clientId} as ${validated.defaultScope ? 'default' : 'optional'}`);

  const client = keycloak.getClient();

  if (validated.defaultScope) {
    await client.clients.addDefaultClientScope({
      id: validated.clientId,
      clientScopeId: validated.scopeId,
    });
  } else {
    await client.clients.addOptionalClientScope({
      id: validated.clientId,
      clientScopeId: validated.scopeId,
    });
  }

  logger.info('Client scope assigned successfully');

  return {
    success: true,
    clientId: validated.clientId,
    scopeId: validated.scopeId,
    defaultScope: validated.defaultScope,
    warnings: safetyResult.warnings,
  };
}

/**
 * Remove client scope from a client
 */
export async function removeClientScope(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = removeClientScopeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'remove-client-scope');
  logSafetyCheck('remove-client-scope', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Removing client scope ${validated.scopeId} from client ${validated.clientId}`);

  const client = keycloak.getClient();

  // Try removing from both default and optional scopes
  try {
    await client.clients.delDefaultClientScope({
      id: validated.clientId,
      clientScopeId: validated.scopeId,
    });
    logger.info('Removed from default client scopes');
  } catch (error) {
    // May not be in default scopes, try optional
    await client.clients.delOptionalClientScope({
      id: validated.clientId,
      clientScopeId: validated.scopeId,
    });
    logger.info('Removed from optional client scopes');
  }

  return {
    success: true,
    clientId: validated.clientId,
    scopeId: validated.scopeId,
    warnings: safetyResult.warnings,
  };
}
