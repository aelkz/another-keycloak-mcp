/**
 * Authentication flow and required action management tools
 */

import type { KeycloakService } from '../services/keycloak.js';
import type { ServerConfig } from '../types/index.js';
import { logger } from '../utils/logger.js';
import {
  listAuthenticationFlowsSchema,
  getAuthenticationFlowSchema,
  listRequiredActionsSchema,
} from '../schemas/index.js';

/**
 * List authentication flows
 */
export async function listAuthenticationFlows(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listAuthenticationFlowsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing authentication flows for realm: ${validated.realm}`);

  const client = keycloak.getClient();
  const flows = await client.authenticationManagement.getFlows();

  logger.info(`Found ${flows.length} authentication flows`);

  return {
    realm: validated.realm,
    count: flows.length,
    flows: flows.map(f => ({
      id: f.id,
      alias: f.alias,
      description: f.description,
      providerId: f.providerId,
      topLevel: f.topLevel,
      builtIn: f.builtIn,
    })),
  };
}

/**
 * Get authentication flow details
 */
export async function getAuthenticationFlow(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = getAuthenticationFlowSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Getting authentication flow: ${validated.flowId}`);

  const client = keycloak.getClient();

  // Get the flow
  const flows = await client.authenticationManagement.getFlows();
  const flow = flows.find(f => f.id === validated.flowId);

  if (!flow) {
    throw new Error(`Authentication flow not found: ${validated.flowId}`);
  }

  // Get executions for the flow
  let executions: any[] = [];
  try {
    if (flow.alias) {
      executions = await client.authenticationManagement.getExecutions({
        flow: flow.alias,
      });
    }
  } catch (error) {
    logger.warn(`Could not get executions for flow: ${error}`);
  }

  return {
    ...flow,
    executions,
  };
}

/**
 * List required actions
 */
export async function listRequiredActions(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listRequiredActionsSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing required actions for realm: ${validated.realm}`);

  const client = keycloak.getClient();
  const requiredActions = await client.authenticationManagement.getRequiredActions();

  logger.info(`Found ${requiredActions.length} required actions`);

  return {
    realm: validated.realm,
    count: requiredActions.length,
    requiredActions: requiredActions.map(ra => ({
      alias: ra.alias,
      name: ra.name,
      providerId: ra.providerId,
      enabled: ra.enabled,
      defaultAction: ra.defaultAction,
      priority: ra.priority,
    })),
  };
}
