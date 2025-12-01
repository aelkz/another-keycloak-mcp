/**
 * Safety utilities tests
 */

import { describe, it, expect } from 'vitest';
import { checkOperationSafety } from '../../src/utils/safety.js';
import type { ServerConfig } from '../../src/types/index.js';

describe('Safety Utilities', () => {
  const devConfig: ServerConfig = {
    keycloak: {
      url: 'http://localhost:8080',
      realm: 'test',
      adminUsername: 'admin',
      adminPassword: 'admin',
    },
    operationMode: 'development',
    readOnlyMode: false,
    transport: 'stdio',
    logging: { level: 'info' },
  };

  const prodConfig: ServerConfig = {
    ...devConfig,
    operationMode: 'production',
  };

  const readOnlyConfig: ServerConfig = {
    ...devConfig,
    readOnlyMode: true,
  };

  describe('checkOperationSafety', () => {
    it('should allow read operations in all modes', () => {
      const result = checkOperationSafety(devConfig, 'read', 'test-read');
      expect(result.allowed).toBe(true);
      expect(result.warnings).toHaveLength(0);
    });

    it('should allow write operations in development mode', () => {
      const result = checkOperationSafety(devConfig, 'create', 'test-create');
      expect(result.allowed).toBe(true);
    });

    it('should block write operations in read-only mode', () => {
      const result = checkOperationSafety(readOnlyConfig, 'create', 'test-create');
      expect(result.allowed).toBe(false);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should warn for write operations in production mode', () => {
      const result = checkOperationSafety(prodConfig, 'update', 'test-update');
      expect(result.allowed).toBe(true);
      expect(result.requiresConfirmation).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should warn for destructive operations', () => {
      const result = checkOperationSafety(devConfig, 'delete', 'test-delete', true);
      expect(result.allowed).toBe(true);
      expect(result.requiresConfirmation).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });
});
