/**
 * Core type definitions for AKC-MCP
 */

export type OperationMode = 'development' | 'production';
export type TransportType = 'stdio' | 'http';
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

/**
 * Server configuration interface
 */
export interface ServerConfig {
  keycloak: {
    url: string;
    realm: string;
    adminUsername?: string;
    adminPassword?: string;
    clientId?: string;
    clientSecret?: string;
  };
  operationMode: OperationMode;
  readOnlyMode: boolean;
  transport: TransportType;
  http?: {
    port: number;
    host: string;
  };
  logging: {
    level: LogLevel;
  };
}

/**
 * Safety check result
 */
export interface SafetyCheckResult {
  allowed: boolean;
  warnings: string[];
  requiresConfirmation: boolean;
}

/**
 * Operation types for safety checks
 */
export type OperationType = 'read' | 'create' | 'update' | 'delete';

/**
 * User search criteria
 */
export interface UserSearchCriteria {
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  exact?: boolean;
  max?: number;
}

/**
 * Enhanced user representation with additional lookup data
 */
export interface EnhancedUserRepresentation {
  id?: string;
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
  emailVerified?: boolean;
  attributes?: Record<string, string[]>;
  federatedIdentities?: FederatedIdentity[];
  groups?: string[];
  createdTimestamp?: number;
}

/**
 * Federated identity (IDP link)
 */
export interface FederatedIdentity {
  identityProvider?: string;
  userId?: string;
  userName?: string;
}

/**
 * Group representation
 */
export interface GroupRepresentation {
  id?: string;
  name?: string;
  path?: string;
  subGroups?: GroupRepresentation[];
  attributes?: Record<string, string[]>;
}

/**
 * Authentication flow representation
 */
export interface AuthenticationFlowRepresentation {
  id?: string;
  alias?: string;
  description?: string;
  providerId?: string;
  topLevel?: boolean;
  builtIn?: boolean;
  authenticationExecutions?: AuthenticationExecutionRepresentation[];
}

/**
 * Authentication execution representation
 */
export interface AuthenticationExecutionRepresentation {
  authenticator?: string;
  requirement?: string;
  priority?: number;
  flowAlias?: string;
}

/**
 * Required action representation
 */
export interface RequiredActionRepresentation {
  alias?: string;
  name?: string;
  providerId?: string;
  enabled?: boolean;
  defaultAction?: boolean;
  priority?: number;
  config?: Record<string, any>;
}

/**
 * Session representation
 */
export interface UserSessionRepresentation {
  id?: string;
  username?: string;
  userId?: string;
  ipAddress?: string;
  start?: number;
  lastAccess?: number;
  clients?: Record<string, string>;
}

/**
 * Realm statistics
 */
export interface RealmStats {
  users: number;
  groups: number;
  clients: number;
  sessions: number;
}
