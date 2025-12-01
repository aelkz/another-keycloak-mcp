/**
 * Zod schemas for authentication and realm operations
 */

import { z } from 'zod';

/**
 * List realms schema
 */
export const listRealmsSchema = z.object({
  // No parameters needed for listing realms
});

/**
 * Get realm schema
 */
export const getRealmSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
});

/**
 * List authentication flows schema
 */
export const listAuthenticationFlowsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
});

/**
 * Get authentication flow schema
 */
export const getAuthenticationFlowSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  flowId: z.string().min(1).describe('The authentication flow ID'),
});

/**
 * List required actions schema
 */
export const listRequiredActionsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
});

/**
 * Get realm stats schema
 */
export const getRealmStatsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
});

/**
 * Export realm schema
 */
export const exportRealmSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  includeUsers: z.boolean().optional().default(false).describe('Include users in export'),
  includeClients: z.boolean().optional().default(true).describe('Include clients in export'),
  includeGroups: z.boolean().optional().default(true).describe('Include groups in export'),
  includeRoles: z.boolean().optional().default(true).describe('Include roles in export'),
});

/**
 * Check SAML certificates schema
 */
export const checkSamlCertificatesSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  warnDays: z.number().int().positive().optional().default(30).describe('Number of days before expiration to warn'),
});

/**
 * List realm SPIs schema
 */
export const listRealmSpisSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
});

/**
 * List client scopes schema
 */
export const listClientScopesSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
});

/**
 * Get client scope schema
 */
export const getClientScopeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  scopeId: z.string().min(1).describe('The client scope ID'),
});

/**
 * Create client scope schema
 */
export const createClientScopeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  name: z.string().min(1).describe('Client scope name'),
  description: z.string().optional().describe('Client scope description'),
  protocol: z.enum(['openid-connect', 'saml']).optional().default('openid-connect').describe('Protocol'),
  attributes: z.record(z.string()).optional().describe('Client scope attributes'),
});

/**
 * Update client scope schema
 */
export const updateClientScopeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  scopeId: z.string().min(1).describe('The client scope ID'),
  name: z.string().optional().describe('Client scope name'),
  description: z.string().optional().describe('Client scope description'),
  attributes: z.record(z.string()).optional().describe('Client scope attributes'),
});

/**
 * Delete client scope schema
 */
export const deleteClientScopeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  scopeId: z.string().min(1).describe('The client scope ID'),
});

/**
 * Assign client scope to client schema
 */
export const assignClientScopeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  clientId: z.string().min(1).describe('The client ID'),
  scopeId: z.string().min(1).describe('The client scope ID'),
  defaultScope: z.boolean().optional().default(true).describe('Whether to add as default scope (true) or optional scope (false)'),
});

/**
 * Remove client scope from client schema
 */
export const removeClientScopeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  clientId: z.string().min(1).describe('The client ID'),
  scopeId: z.string().min(1).describe('The client scope ID'),
});
