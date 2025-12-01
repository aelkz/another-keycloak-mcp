/**
 * Basic realm operations (CRUD and stats)
 */

import type { KeycloakService } from '../services/keycloak.js';
import type { ServerConfig } from '../types/index.js';
import { logger } from '../utils/logger.js';
import {
  listRealmsSchema,
  getRealmSchema,
  getRealmStatsSchema,
} from '../schemas/index.js';

/**
 * List all realms
 */
export async function listRealms(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  listRealmsSchema.parse(params);
  await keycloak.ensureAuthenticated();

  logger.info('Listing all realms');

  const client = keycloak.getClient();
  const realms = await client.realms.find();

  logger.info(`Found ${realms.length} realms`);

  return {
    count: realms.length,
    realms: realms.map(r => ({
      id: r.id,
      realm: r.realm,
      displayName: r.displayName,
      enabled: r.enabled,
    })),
  };
}

/**
 * Get realm details
 */
export async function getRealm(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getRealmSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting realm details: ${validated.realm}`);

  const client = keycloak.getClient();
  const realm = await client.realms.findOne({ realm: validated.realm });

  if (!realm) {
    throw new Error(`Realm not found: ${validated.realm}`);
  }

  return realm;
}

/**
 * Get realm statistics
 */
export async function getRealmStats(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getRealmStatsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting statistics for realm: ${validated.realm}`);

  const client = keycloak.getClient();

  // Get counts for different resources
  const users = await client.users.count();
  const groups = await client.groups.count();
  const clients = await client.clients.find();

  // Get session count (if available)
  let sessionCount = 0;
  try {
    const sessions = await client.realms.getClientSessionStats({ realm: validated.realm });
    sessionCount = sessions.reduce((sum, s) => sum + (Number(s.active) || 0), 0);
  } catch (error) {
    logger.warn('Could not get session statistics');
  }

  return {
    realm: validated.realm,
    stats: {
      users,
      groups: groups.count || 0,
      clients: clients.length,
      sessions: sessionCount,
    },
  };
}
