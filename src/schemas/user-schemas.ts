/**
 * Zod schemas for user management operations
 */

import { z } from 'zod';

/**
 * Search user schema
 */
export const searchUserSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm to search in'),
  username: z.string().optional().describe('Username to search for'),
  email: z.string().optional().describe('Email address to search for'),
  firstName: z.string().optional().describe('First name to search for'),
  lastName: z.string().optional().describe('Last name to search for'),
  exact: z.boolean().optional().default(false).describe('Whether to perform exact match'),
  max: z.number().int().positive().optional().default(100).describe('Maximum number of results'),
}).refine(
  (data) => data.username || data.email || data.firstName || data.lastName,
  { message: 'At least one search criteria must be provided' }
);

/**
 * Get user details schema
 */
export const getUserDetailsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
  includeAttributes: z.boolean().optional().default(true).describe('Include user attributes'),
  includeGroups: z.boolean().optional().default(true).describe('Include group memberships'),
  includeIdpLinks: z.boolean().optional().default(true).describe('Include identity provider links'),
});

/**
 * Check multiple accounts schema
 */
export const checkMultipleAccountsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  email: z.string().email().describe('Email address to check for multiple accounts'),
});

/**
 * Check user IDP broker link schema
 */
export const checkUserIdpBrokerLinkSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
  identityProvider: z.string().optional().describe('Specific identity provider to check (optional)'),
});

/**
 * Get user IDP links schema
 */
export const getUserIdpLinksSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
});

/**
 * List user attributes schema
 */
export const listUserAttributesSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
});

/**
 * List user sessions schema
 */
export const listUserSessionsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
});

/**
 * Create user schema
 */
export const createUserSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  username: z.string().min(1).describe('Username'),
  email: z.string().email().optional().describe('Email address'),
  firstName: z.string().optional().describe('First name'),
  lastName: z.string().optional().describe('Last name'),
  enabled: z.boolean().optional().default(true).describe('Whether the user is enabled'),
  emailVerified: z.boolean().optional().default(false).describe('Whether email is verified'),
  attributes: z.record(z.array(z.string())).optional().describe('Custom attributes'),
  temporaryPassword: z.string().optional().describe('Temporary password'),
});

/**
 * Update user schema
 */
export const updateUserSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
  username: z.string().optional().describe('Username'),
  email: z.string().email().optional().describe('Email address'),
  firstName: z.string().optional().describe('First name'),
  lastName: z.string().optional().describe('Last name'),
  enabled: z.boolean().optional().describe('Whether the user is enabled'),
  emailVerified: z.boolean().optional().describe('Whether email is verified'),
  attributes: z.record(z.array(z.string())).optional().describe('Custom attributes'),
});

/**
 * Delete user schema
 */
export const deleteUserSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
});

/**
 * Reset password schema
 */
export const resetPasswordSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
  password: z.string().min(1).describe('New password'),
  temporary: z.boolean().optional().default(true).describe('Whether password is temporary'),
});

/**
 * Enable/disable user schema
 */
export const toggleUserStatusSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
  enabled: z.boolean().describe('Whether to enable or disable the user'),
});

/**
 * List users schema
 */
export const listUsersSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  max: z.number().int().positive().optional().default(100).describe('Maximum number of results'),
  first: z.number().int().nonnegative().optional().default(0).describe('First result index (pagination)'),
});
