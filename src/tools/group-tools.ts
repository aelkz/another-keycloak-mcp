/**
 * Group management tools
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
  listGroupsSchema,
  getGroupSchema,
  createGroupSchema,
  updateGroupSchema,
  deleteGroupSchema,
  addUserToGroupSchema,
  removeUserFromGroupSchema,
  listUserGroupsSchema,
  listGroupMembersSchema,
  searchGroupsByAttributesSchema,
  getGroupAttributesSchema,
  setGroupAttributeSchema,
  deleteGroupAttributeSchema,
  toggleGroupBooleanAttributeSchema,
  getParentGroupsSchema,
  getSubgroupsSchema,
} from '../schemas/index.js';

/**
 * List groups in a realm
 */
export async function listGroups(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listGroupsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing groups in realm: ${validated.realm}`);

  const client = keycloak.getClient();
  const groups = await client.groups.find({
    search: validated.search,
    first: validated.first,
    max: validated.max,
    briefRepresentation: validated.briefRepresentation,
  });

  logger.info(`Found ${groups.length} groups`);

  return {
    count: groups.length,
    groups,
  };
}

/**
 * Get group details
 */
export async function getGroup(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getGroupSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting group details: ${validated.groupId}`);

  const client = keycloak.getClient();
  const group = await client.groups.findOne({ id: validated.groupId });

  if (!group) {
    throw new Error(`Group not found: ${validated.groupId}`);
  }

  return group;
}

/**
 * Create a new group
 */
export async function createGroup(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = createGroupSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'create', 'create-group');
  logSafetyCheck('create-group', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Creating group: ${validated.name} in realm: ${validated.realm}`);

  const client = keycloak.getClient();

  const groupData: any = {
    name: validated.name,
    attributes: validated.attributes,
  };

  let result;
  if (validated.parentId) {
    // Create as subgroup
    result = await client.groups.createChildGroup(
      { id: validated.parentId },
      groupData
    );
  } else {
    // Create as root group
    result = await client.groups.create(groupData);
  }

  logger.info(`Group created successfully: ${result.id}`);

  return {
    success: true,
    groupId: result.id,
    name: validated.name,
    warnings: safetyResult.warnings,
  };
}

/**
 * Update a group
 */
export async function updateGroup(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = updateGroupSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'update-group');
  logSafetyCheck('update-group', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Updating group: ${validated.groupId}`);

  const client = keycloak.getClient();

  const updateData: any = {};
  if (validated.name) updateData.name = validated.name;
  if (validated.attributes) updateData.attributes = validated.attributes;

  await client.groups.update({ id: validated.groupId }, updateData);

  logger.info(`Group updated successfully: ${validated.groupId}`);

  return {
    success: true,
    groupId: validated.groupId,
    warnings: safetyResult.warnings,
  };
}

/**
 * Delete a group
 */
export async function deleteGroup(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = deleteGroupSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'delete', 'delete-group', true);
  logSafetyCheck('delete-group', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.warn(`Deleting group: ${validated.groupId}`);

  const client = keycloak.getClient();
  await client.groups.del({ id: validated.groupId });

  logger.info(`Group deleted successfully: ${validated.groupId}`);

  return {
    success: true,
    groupId: validated.groupId,
    warnings: safetyResult.warnings,
  };
}

/**
 * Add user to group
 */
export async function addUserToGroup(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = addUserToGroupSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'add-user-to-group');
  logSafetyCheck('add-user-to-group', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Adding user ${validated.userId} to group ${validated.groupId}`);

  const client = keycloak.getClient();
  await client.users.addToGroup({
    id: validated.userId,
    groupId: validated.groupId,
  });

  logger.info(`User added to group successfully`);

  return {
    success: true,
    userId: validated.userId,
    groupId: validated.groupId,
    warnings: safetyResult.warnings,
  };
}

/**
 * Remove user from group
 */
export async function removeUserFromGroup(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = removeUserFromGroupSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'remove-user-from-group');
  logSafetyCheck('remove-user-from-group', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Removing user ${validated.userId} from group ${validated.groupId}`);

  const client = keycloak.getClient();
  await client.users.delFromGroup({
    id: validated.userId,
    groupId: validated.groupId,
  });

  logger.info(`User removed from group successfully`);

  return {
    success: true,
    userId: validated.userId,
    groupId: validated.groupId,
    warnings: safetyResult.warnings,
  };
}

/**
 * List user's groups
 */
export async function listUserGroups(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listUserGroupsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing groups for user: ${validated.userId}`);

  const client = keycloak.getClient();
  const groups = await client.users.listGroups({ id: validated.userId });

  logger.info(`Found ${groups.length} groups for user`);

  return {
    userId: validated.userId,
    count: groups.length,
    groups,
  };
}

/**
 * List group members
 */
export async function listGroupMembers(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listGroupMembersSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing members of group: ${validated.groupId}`);

  const client = keycloak.getClient();
  const members = await client.groups.listMembers({
    id: validated.groupId,
    first: validated.first,
    max: validated.max,
  });

  logger.info(`Found ${members.length} members in group`);

  return {
    groupId: validated.groupId,
    count: members.length,
    members: members.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      enabled: u.enabled,
    })),
  };
}

/**
 * Search groups by attributes
 */
export async function searchGroupsByAttributes(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = searchGroupsByAttributesSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Searching groups by attribute: ${validated.attributeKey}`);

  const client = keycloak.getClient();
  const allGroups = await client.groups.find({ briefRepresentation: false });

  // Filter groups by attribute
  const matchingGroups = allGroups.filter(group => {
    if (!group.attributes || !group.attributes[validated.attributeKey]) {
      return false;
    }

    // If no value specified, just check if attribute exists
    if (!validated.attributeValue) {
      return true;
    }

    const attributeValues = group.attributes[validated.attributeKey];
    if (validated.exact) {
      return attributeValues.includes(validated.attributeValue);
    } else {
      return attributeValues.some((v: string) =>
        v.toLowerCase().includes(validated.attributeValue!.toLowerCase())
      );
    }
  });

  logger.info(`Found ${matchingGroups.length} groups matching attribute criteria`);

  return {
    attributeKey: validated.attributeKey,
    attributeValue: validated.attributeValue,
    count: matchingGroups.length,
    groups: matchingGroups.map(g => ({
      id: g.id,
      name: g.name,
      path: g.path,
      attributes: g.attributes,
    })),
  };
}

/**
 * Get group attributes
 */
export async function getGroupAttributes(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getGroupAttributesSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting attributes for group: ${validated.groupId}`);

  const client = keycloak.getClient();
  const group = await client.groups.findOne({ id: validated.groupId });

  if (!group) {
    throw new Error(`Group not found: ${validated.groupId}`);
  }

  return {
    groupId: validated.groupId,
    groupName: group.name,
    attributes: group.attributes || {},
  };
}

/**
 * Set group attribute
 */
export async function setGroupAttribute(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = setGroupAttributeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'set-group-attribute');
  logSafetyCheck('set-group-attribute', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Setting attribute ${validated.attributeKey} for group: ${validated.groupId}`);

  const client = keycloak.getClient();

  // Get current group
  const group = await client.groups.findOne({ id: validated.groupId });
  if (!group) {
    throw new Error(`Group not found: ${validated.groupId}`);
  }

  // Update attributes
  const updatedAttributes = {
    ...(group.attributes || {}),
    [validated.attributeKey]: validated.attributeValue,
  };

  await client.groups.update(
    { id: validated.groupId },
    { attributes: updatedAttributes }
  );

  logger.info(`Attribute set successfully`);

  return {
    success: true,
    groupId: validated.groupId,
    attributeKey: validated.attributeKey,
    attributeValue: validated.attributeValue,
    warnings: safetyResult.warnings,
  };
}

/**
 * Delete group attribute
 */
export async function deleteGroupAttribute(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = deleteGroupAttributeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'delete-group-attribute');
  logSafetyCheck('delete-group-attribute', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Deleting attribute ${validated.attributeKey} from group: ${validated.groupId}`);

  const client = keycloak.getClient();

  // Get current group
  const group = await client.groups.findOne({ id: validated.groupId });
  if (!group) {
    throw new Error(`Group not found: ${validated.groupId}`);
  }

  // Remove the attribute
  const updatedAttributes = { ...(group.attributes || {}) };
  delete updatedAttributes[validated.attributeKey];

  await client.groups.update(
    { id: validated.groupId },
    { attributes: updatedAttributes }
  );

  logger.info(`Attribute deleted successfully`);

  return {
    success: true,
    groupId: validated.groupId,
    attributeKey: validated.attributeKey,
    warnings: safetyResult.warnings,
  };
}

/**
 * Toggle group boolean attribute
 */
export async function toggleGroupBooleanAttribute(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = toggleGroupBooleanAttributeSchema.parse(params);

  // Safety check
  const safetyResult = checkOperationSafety(config, 'update', 'toggle-group-boolean-attribute');
  logSafetyCheck('toggle-group-boolean-attribute', safetyResult);

  if (!safetyResult.allowed) {
    throw createBlockedOperationError(safetyResult.warnings);
  }

  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Toggling boolean attribute ${validated.attributeKey} to ${validated.enabled} for group: ${validated.groupId}`);

  const client = keycloak.getClient();

  // Get current group
  const group = await client.groups.findOne({ id: validated.groupId });
  if (!group) {
    throw new Error(`Group not found: ${validated.groupId}`);
  }

  // Update boolean attribute
  const updatedAttributes = {
    ...(group.attributes || {}),
    [validated.attributeKey]: [String(validated.enabled)],
  };

  await client.groups.update(
    { id: validated.groupId },
    { attributes: updatedAttributes }
  );

  logger.info(`Boolean attribute toggled successfully`);

  return {
    success: true,
    groupId: validated.groupId,
    attributeKey: validated.attributeKey,
    enabled: validated.enabled,
    warnings: safetyResult.warnings,
  };
}

/**
 * Get parent groups (traverse up the hierarchy)
 */
export async function getParentGroups(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getParentGroupsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting parent groups for: ${validated.groupId}`);

  const client = keycloak.getClient();
  const group = await client.groups.findOne({ id: validated.groupId });

  if (!group) {
    throw new Error(`Group not found: ${validated.groupId}`);
  }

  const parents: any[] = [];

  // Parse the path to get parent groups
  if (group.path) {
    const pathParts = group.path.split('/').filter(p => p);

    // Get all groups and find parents by matching path segments
    const allGroups = await client.groups.find({ briefRepresentation: false });

    for (let i = 0; i < pathParts.length - 1; i++) {
      const parentPath = '/' + pathParts.slice(0, i + 1).join('/');
      const parent = allGroups.find(g => g.path === parentPath);
      if (parent) {
        parents.push({
          id: parent.id,
          name: parent.name,
          path: parent.path,
        });
      }
    }
  }

  return {
    groupId: validated.groupId,
    groupName: group.name,
    groupPath: group.path,
    parentCount: parents.length,
    parents,
  };
}

/**
 * Get subgroups (children)
 */
export async function getSubgroups(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getSubgroupsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting subgroups for: ${validated.groupId}`);

  const client = keycloak.getClient();
  const group = await client.groups.findOne({ id: validated.groupId });

  if (!group) {
    throw new Error(`Group not found: ${validated.groupId}`);
  }

  // Helper function to flatten nested subgroups
  const flattenSubgroups = (subgroups: any[]): any[] => {
    let result: any[] = [];
    for (const sg of subgroups) {
      result.push({
        id: sg.id,
        name: sg.name,
        path: sg.path,
      });
      if (validated.includeNested && sg.subGroups && sg.subGroups.length > 0) {
        result = result.concat(flattenSubgroups(sg.subGroups));
      }
    }
    return result;
  };

  const subgroups = validated.includeNested
    ? flattenSubgroups(group.subGroups || [])
    : (group.subGroups || []).map((sg: any) => ({
        id: sg.id,
        name: sg.name,
        path: sg.path,
      }));

  return {
    groupId: validated.groupId,
    groupName: group.name,
    groupPath: group.path,
    includeNested: validated.includeNested,
    subgroupCount: subgroups.length,
    subgroups,
  };
}
