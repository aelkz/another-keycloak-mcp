/**
 * Safety and operation mode checking utilities
 */

import type { ServerConfig, OperationType, SafetyCheckResult } from '../types/index.js';
import { SAFETY_WARNINGS } from '../common/constants.js';
import { logger } from './logger.js';

/**
 * Check if an operation is allowed based on configuration
 */
export function checkOperationSafety(
  config: ServerConfig,
  operationType: OperationType,
  operationName: string,
  isDestructive: boolean = false
): SafetyCheckResult {
  const warnings: string[] = [];
  let allowed = true;
  let requiresConfirmation = false;

  // Read operations are always allowed
  if (operationType === 'read') {
    return { allowed: true, warnings: [], requiresConfirmation: false };
  }

  // Check read-only mode
  if (config.readOnlyMode) {
    logger.warn(`${operationName}: ${SAFETY_WARNINGS.READ_ONLY_VIOLATION}`);
    return {
      allowed: false,
      warnings: [SAFETY_WARNINGS.READ_ONLY_VIOLATION],
      requiresConfirmation: false,
    };
  }

  // Production mode checks for write operations
  if (config.operationMode === 'production') {
    warnings.push(SAFETY_WARNINGS.PRODUCTION_WRITE);
    requiresConfirmation = true;

    // Additional warning for destructive operations
    if (isDestructive) {
      warnings.push(SAFETY_WARNINGS.DESTRUCTIVE_OPERATION);
    }
  }

  // Specific operation type warnings
  switch (operationType) {
    case 'delete':
      warnings.push(SAFETY_WARNINGS.DESTRUCTIVE_OPERATION);
      requiresConfirmation = true;
      break;
    case 'update':
      if (isDestructive) {
        warnings.push(SAFETY_WARNINGS.DESTRUCTIVE_OPERATION);
        requiresConfirmation = true;
      }
      break;
  }

  return {
    allowed,
    warnings,
    requiresConfirmation,
  };
}

/**
 * Check if user deletion is allowed
 */
export function checkUserDeletionSafety(config: ServerConfig): SafetyCheckResult {
  const result = checkOperationSafety(config, 'delete', 'delete-user', true);
  result.warnings.push(SAFETY_WARNINGS.USER_DELETION);
  return result;
}

/**
 * Check if password reset is allowed
 */
export function checkPasswordResetSafety(config: ServerConfig): SafetyCheckResult {
  const result = checkOperationSafety(config, 'update', 'reset-password', true);
  result.warnings.push(SAFETY_WARNINGS.PASSWORD_RESET);
  return result;
}

/**
 * Check if batch operation is allowed
 */
export function checkBatchOperationSafety(
  config: ServerConfig,
  operationType: OperationType,
  count: number
): SafetyCheckResult {
  const result = checkOperationSafety(config, operationType, 'batch-operation', count > 1);

  if (count > 1) {
    result.warnings.push(`${SAFETY_WARNINGS.BATCH_OPERATION} (${count} items)`);
    result.requiresConfirmation = true;
  }

  return result;
}

/**
 * Log safety check result
 */
export function logSafetyCheck(operationName: string, result: SafetyCheckResult): void {
  if (!result.allowed) {
    logger.error(`${operationName}: Operation blocked - ${result.warnings.join(', ')}`);
  } else if (result.warnings.length > 0) {
    logger.warn(`${operationName}: ${result.warnings.join(', ')}`);
  } else {
    logger.debug(`${operationName}: Safety check passed`);
  }
}

/**
 * Create an error for blocked operations
 */
export function createBlockedOperationError(warnings: string[]): Error {
  return new Error(`Operation blocked: ${warnings.join(', ')}`);
}

/**
 * Format safety warnings for user display
 */
export function formatSafetyWarnings(warnings: string[]): string {
  if (warnings.length === 0) return '';

  return `⚠️  Safety Warnings:\n${warnings.map(w => `  - ${w}`).join('\n')}`;
}
