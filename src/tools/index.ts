/**
 * Tool registry and exports
 */

import type { KeycloakService } from '../services/keycloak.js';
import type { ServerConfig } from '../types/index.js';

// User tools
import {
  searchUser,
  getUserDetails,
  checkMultipleAccounts,
  checkUserIdpBrokerLink,
  getUserIdpLinks,
  listUserAttributes,
  listUserSessions,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
  toggleUserStatus,
  listUsers,
} from './user-tools.js';

// Group tools
import {
  listGroups,
  getGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  addUserToGroup,
  removeUserFromGroup,
  listUserGroups,
  listGroupMembers,
  searchGroupsByAttributes,
  getGroupAttributes,
  setGroupAttribute,
  deleteGroupAttribute,
  toggleGroupBooleanAttribute,
  getParentGroups,
  getSubgroups,
} from './group-tools.js';

// Realm operations (basic CRUD and stats)
import {
  listRealms,
  getRealm,
  getRealmStats,
} from './realm-operations.js';

// Realm tools (advanced: export, SAML, SPIs)
import {
  exportRealm,
  checkSamlCertificates,
  listRealmSpis,
} from './realm-tools.js';

// Authentication tools
import {
  listAuthenticationFlows,
  getAuthenticationFlow,
  listRequiredActions,
} from './authentication-tools.js';

// Client scope tools
import {
  listClientScopes,
  getClientScope,
  createClientScope,
  updateClientScope,
  deleteClientScope,
  assignClientScope,
  removeClientScope,
} from './client-scope-tools.js';

// Import schemas
import * as userSchemas from '../schemas/user-schemas.js';
import * as groupSchemas from '../schemas/group-schemas.js';
import * as authSchemas from '../schemas/auth-schemas.js';

/**
 * Tool handler function type
 */
export type ToolHandler = (
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
) => Promise<any>;

/**
 * Tool definition
 */
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: any;
  handler: ToolHandler;
}

/**
 * All available tools
 */
export const TOOLS: ToolDefinition[] = [
  // User Management Tools
  {
    name: 'search-user',
    description: 'Search for users using multiple criteria (username, email, first name, last name). Supports exact and fuzzy matching.',
    inputSchema: userSchemas.searchUserSchema,
    handler: searchUser,
  },
  {
    name: 'get-user-details',
    description: 'Get comprehensive user details including attributes, groups, and identity provider links.',
    inputSchema: userSchemas.getUserDetailsSchema,
    handler: getUserDetails,
  },
  {
    name: 'check-multiple-accounts',
    description: 'Check if multiple user accounts exist with the same email address.',
    inputSchema: userSchemas.checkMultipleAccountsSchema,
    handler: checkMultipleAccounts,
  },
  {
    name: 'check-user-idp-broker-link',
    description: 'Check if a user account is linked to an Identity Provider (broker link in database).',
    inputSchema: userSchemas.checkUserIdpBrokerLinkSchema,
    handler: checkUserIdpBrokerLink,
  },
  {
    name: 'get-user-idp-links',
    description: 'Get all identity provider links for a user.',
    inputSchema: userSchemas.getUserIdpLinksSchema,
    handler: getUserIdpLinks,
  },
  {
    name: 'list-user-attributes',
    description: 'List all custom attributes for a user.',
    inputSchema: userSchemas.listUserAttributesSchema,
    handler: listUserAttributes,
  },
  {
    name: 'list-user-sessions',
    description: 'List all active sessions for a user.',
    inputSchema: userSchemas.listUserSessionsSchema,
    handler: listUserSessions,
  },
  {
    name: 'create-user',
    description: 'Create a new user in Keycloak. Supports setting initial password, attributes, and email verification status.',
    inputSchema: userSchemas.createUserSchema,
    handler: createUser,
  },
  {
    name: 'update-user',
    description: 'Update an existing user\'s information.',
    inputSchema: userSchemas.updateUserSchema,
    handler: updateUser,
  },
  {
    name: 'delete-user',
    description: 'Delete a user from Keycloak. This is a destructive operation that cannot be undone.',
    inputSchema: userSchemas.deleteUserSchema,
    handler: deleteUser,
  },
  {
    name: 'reset-password',
    description: 'Reset a user\'s password. Can set temporary or permanent password.',
    inputSchema: userSchemas.resetPasswordSchema,
    handler: resetPassword,
  },
  {
    name: 'toggle-user-status',
    description: 'Enable or disable a user account.',
    inputSchema: userSchemas.toggleUserStatusSchema,
    handler: toggleUserStatus,
  },
  {
    name: 'list-users',
    description: 'List all users in a realm with pagination support.',
    inputSchema: userSchemas.listUsersSchema,
    handler: listUsers,
  },

  // Group Management Tools
  {
    name: 'list-groups',
    description: 'List all groups in a realm with optional search filtering.',
    inputSchema: groupSchemas.listGroupsSchema,
    handler: listGroups,
  },
  {
    name: 'get-group',
    description: 'Get detailed information about a specific group.',
    inputSchema: groupSchemas.getGroupSchema,
    handler: getGroup,
  },
  {
    name: 'create-group',
    description: 'Create a new group. Supports creating root groups or subgroups.',
    inputSchema: groupSchemas.createGroupSchema,
    handler: createGroup,
  },
  {
    name: 'update-group',
    description: 'Update a group\'s name or attributes.',
    inputSchema: groupSchemas.updateGroupSchema,
    handler: updateGroup,
  },
  {
    name: 'delete-group',
    description: 'Delete a group. This is a destructive operation.',
    inputSchema: groupSchemas.deleteGroupSchema,
    handler: deleteGroup,
  },
  {
    name: 'add-user-to-group',
    description: 'Add a user to a group.',
    inputSchema: groupSchemas.addUserToGroupSchema,
    handler: addUserToGroup,
  },
  {
    name: 'remove-user-from-group',
    description: 'Remove a user from a group.',
    inputSchema: groupSchemas.removeUserFromGroupSchema,
    handler: removeUserFromGroup,
  },
  {
    name: 'list-user-groups',
    description: 'List all groups a user belongs to.',
    inputSchema: groupSchemas.listUserGroupsSchema,
    handler: listUserGroups,
  },
  {
    name: 'list-group-members',
    description: 'List all users in a specific group.',
    inputSchema: groupSchemas.listGroupMembersSchema,
    handler: listGroupMembers,
  },
  {
    name: 'search-groups-by-attributes',
    description: 'Search for groups by their attributes (key-value pairs).',
    inputSchema: groupSchemas.searchGroupsByAttributesSchema,
    handler: searchGroupsByAttributes,
  },
  {
    name: 'get-group-attributes',
    description: 'Get all attributes for a specific group.',
    inputSchema: groupSchemas.getGroupAttributesSchema,
    handler: getGroupAttributes,
  },
  {
    name: 'set-group-attribute',
    description: 'Set or update a group attribute.',
    inputSchema: groupSchemas.setGroupAttributeSchema,
    handler: setGroupAttribute,
  },
  {
    name: 'delete-group-attribute',
    description: 'Delete a group attribute.',
    inputSchema: groupSchemas.deleteGroupAttributeSchema,
    handler: deleteGroupAttribute,
  },
  {
    name: 'toggle-group-boolean-attribute',
    description: 'Toggle a boolean group attribute (stored as "true"/"false" string values).',
    inputSchema: groupSchemas.toggleGroupBooleanAttributeSchema,
    handler: toggleGroupBooleanAttribute,
  },
  {
    name: 'get-parent-groups',
    description: 'Get all parent groups in the hierarchy for a given group.',
    inputSchema: groupSchemas.getParentGroupsSchema,
    handler: getParentGroups,
  },
  {
    name: 'get-subgroups',
    description: 'Get all subgroups (children) of a group, with optional recursive nesting.',
    inputSchema: groupSchemas.getSubgroupsSchema,
    handler: getSubgroups,
  },

  // Authentication & Realm Tools
  {
    name: 'list-realms',
    description: 'List all available Keycloak realms.',
    inputSchema: authSchemas.listRealmsSchema,
    handler: listRealms,
  },
  {
    name: 'get-realm',
    description: 'Get detailed configuration for a specific realm.',
    inputSchema: authSchemas.getRealmSchema,
    handler: getRealm,
  },
  {
    name: 'list-authentication-flows',
    description: 'List all authentication flows configured in a realm.',
    inputSchema: authSchemas.listAuthenticationFlowsSchema,
    handler: listAuthenticationFlows,
  },
  {
    name: 'get-authentication-flow',
    description: 'Get detailed information about a specific authentication flow including its executions.',
    inputSchema: authSchemas.getAuthenticationFlowSchema,
    handler: getAuthenticationFlow,
  },
  {
    name: 'list-required-actions',
    description: 'List all required actions configured in a realm.',
    inputSchema: authSchemas.listRequiredActionsSchema,
    handler: listRequiredActions,
  },
  {
    name: 'get-realm-stats',
    description: 'Get statistics about a realm (user count, group count, client count, session count).',
    inputSchema: authSchemas.getRealmStatsSchema,
    handler: getRealmStats,
  },
  {
    name: 'export-realm',
    description: 'Export realm configuration as JSON with options to include/exclude users, clients, groups, and roles.',
    inputSchema: authSchemas.exportRealmSchema,
    handler: exportRealm,
  },
  {
    name: 'check-saml-certificates',
    description: 'Check SAML signing and encryption certificates for expiration in the realm and SAML clients.',
    inputSchema: authSchemas.checkSamlCertificatesSchema,
    handler: checkSamlCertificates,
  },
  {
    name: 'list-realm-spis',
    description: 'List custom Service Provider Interfaces (SPIs) configured in the realm.',
    inputSchema: authSchemas.listRealmSpisSchema,
    handler: listRealmSpis,
  },

  // Client Scope Tools
  {
    name: 'list-client-scopes',
    description: 'List all client scopes in a realm.',
    inputSchema: authSchemas.listClientScopesSchema,
    handler: listClientScopes,
  },
  {
    name: 'get-client-scope',
    description: 'Get detailed information about a specific client scope including protocol mappers.',
    inputSchema: authSchemas.getClientScopeSchema,
    handler: getClientScope,
  },
  {
    name: 'create-client-scope',
    description: 'Create a new client scope for OIDC or SAML protocols.',
    inputSchema: authSchemas.createClientScopeSchema,
    handler: createClientScope,
  },
  {
    name: 'update-client-scope',
    description: 'Update an existing client scope.',
    inputSchema: authSchemas.updateClientScopeSchema,
    handler: updateClientScope,
  },
  {
    name: 'delete-client-scope',
    description: 'Delete a client scope. This is a destructive operation.',
    inputSchema: authSchemas.deleteClientScopeSchema,
    handler: deleteClientScope,
  },
  {
    name: 'assign-client-scope',
    description: 'Assign a client scope to a client as default or optional scope.',
    inputSchema: authSchemas.assignClientScopeSchema,
    handler: assignClientScope,
  },
  {
    name: 'remove-client-scope',
    description: 'Remove a client scope assignment from a client.',
    inputSchema: authSchemas.removeClientScopeSchema,
    handler: removeClientScope,
  },
];

/**
 * Get tool by name
 */
export function getToolByName(name: string): ToolDefinition | undefined {
  return TOOLS.find(t => t.name === name);
}

/**
 * Get all tool names
 */
export function getToolNames(): string[] {
  return TOOLS.map(t => t.name);
}
