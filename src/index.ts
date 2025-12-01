#!/usr/bin/env node

/**
 * Main entry point for AKC-MCP
 */

import { loadConfig, getConfigSummary } from './config/index.js';
import { initializeLogger, logger } from './utils/logger.js';
import { startStdioServer } from './common/server.js';
import { APP_NAME, APP_VERSION, APP_DESCRIPTION } from './common/constants.js';

/**
 * Main function
 */
async function main() {
  try {
    // Load configuration
    const config = loadConfig();

    // Initialize logger
    initializeLogger(config.logging.level);

    // Log startup information
    logger.info(`=== ${APP_NAME} v${APP_VERSION} ===`);
    logger.info(APP_DESCRIPTION);
    logger.info('');

    // Log configuration summary (safe - no secrets)
    const configSummary = getConfigSummary(config);
    logger.debug('Configuration:', configSummary);

    // Start server based on transport type
    if (config.transport === 'stdio') {
      await startStdioServer(config);
    } else {
      throw new Error(`Transport type "${config.transport}" is not yet implemented`);
    }
  } catch (error) {
    console.error('Fatal error during startup:');
    console.error(error instanceof Error ? error.message : 'Unknown error');

    if (error instanceof Error && error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack);
    }

    process.exit(1);
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection', { promise, reason });
  process.exit(1);
});

// Start the server
main();
