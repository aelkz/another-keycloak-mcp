/**
 * Zod schemas for group management operations
 */

import { z } from 'zod';

/**
 * List groups schema
 */
export const listGroupsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  search: z.string().optional().describe('Search string to filter groups'),
  first: z.number().int().nonnegative().optional().default(0).describe('First result index (pagination)'),
  max: z.number().int().positive().optional().default(100).describe('Maximum number of results'),
  briefRepresentation: z.boolean().optional().default(true).describe('Whether to return brief representation'),
});

/**
 * Get group schema
 */
export const getGroupSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
});

/**
 * Create group schema
 */
export const createGroupSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  name: z.string().min(1).describe('Group name'),
  attributes: z.record(z.array(z.string())).optional().describe('Group attributes'),
  parentId: z.string().optional().describe('Parent group ID (for subgroups)'),
});

/**
 * Update group schema
 */
export const updateGroupSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
  name: z.string().optional().describe('Group name'),
  attributes: z.record(z.array(z.string())).optional().describe('Group attributes'),
});

/**
 * Delete group schema
 */
export const deleteGroupSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
});

/**
 * Add user to group schema
 */
export const addUserToGroupSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
  groupId: z.string().min(1).describe('The group ID'),
});

/**
 * Remove user from group schema
 */
export const removeUserFromGroupSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
  groupId: z.string().min(1).describe('The group ID'),
});

/**
 * List user groups schema
 */
export const listUserGroupsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  userId: z.string().min(1).describe('The user ID'),
});

/**
 * List group members schema
 */
export const listGroupMembersSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
  first: z.number().int().nonnegative().optional().default(0).describe('First result index (pagination)'),
  max: z.number().int().positive().optional().default(100).describe('Maximum number of results'),
});

/**
 * Search groups by attributes schema
 */
export const searchGroupsByAttributesSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  attributeKey: z.string().min(1).describe('Attribute key to search for'),
  attributeValue: z.string().optional().describe('Attribute value to match (optional)'),
  exact: z.boolean().optional().default(true).describe('Whether to perform exact match'),
});

/**
 * Get group attributes schema
 */
export const getGroupAttributesSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
});

/**
 * Set group attribute schema
 */
export const setGroupAttributeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
  attributeKey: z.string().min(1).describe('Attribute key'),
  attributeValue: z.array(z.string()).describe('Attribute values (Keycloak stores as arrays)'),
});

/**
 * Delete group attribute schema
 */
export const deleteGroupAttributeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
  attributeKey: z.string().min(1).describe('Attribute key to delete'),
});

/**
 * Toggle group boolean attribute schema
 */
export const toggleGroupBooleanAttributeSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
  attributeKey: z.string().min(1).describe('Boolean attribute key'),
  enabled: z.boolean().describe('Whether to enable (true) or disable (false) the attribute'),
});

/**
 * Get parent groups schema
 */
export const getParentGroupsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
});

/**
 * Get subgroups schema
 */
export const getSubgroupsSchema = z.object({
  realm: z.string().min(1).describe('The Keycloak realm'),
  groupId: z.string().min(1).describe('The group ID'),
  includeNested: z.boolean().optional().default(false).describe('Include all nested subgroups recursively'),
});
