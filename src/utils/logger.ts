/**
 * Logging utility using Winston
 */

import winston from 'winston';
import type { LogLevel } from '../types/index.js';

const { combine, timestamp, printf, colorize, errors } = winston.format;

/**
 * Custom log format
 */
const logFormat = printf(({ level, message, timestamp, stack }) => {
  const formattedTimestamp = String(timestamp).replace('T', ' ').substring(0, 19);
  return `${formattedTimestamp} [${level}]: ${stack || message}`;
});

/**
 * Create a logger instance
 */
export function createLogger(level: LogLevel = 'info'): winston.Logger {
  return winston.createLogger({
    level,
    format: combine(
      errors({ stack: true }),
      timestamp(),
      colorize(),
      logFormat
    ),
    transports: [
      new winston.transports.Console({
        // Send ALL log levels to stderr to avoid interfering with MCP stdio protocol
        stderrLevels: ['error', 'warn', 'info', 'debug'],
      }),
    ],
  });
}

/**
 * Global logger instance
 */
let loggerInstance: winston.Logger | null = null;

/**
 * Initialize the global logger
 */
export function initializeLogger(level: LogLevel = 'info'): void {
  loggerInstance = createLogger(level);
}

/**
 * Get the global logger instance
 */
export function getLogger(): winston.Logger {
  if (!loggerInstance) {
    loggerInstance = createLogger();
  }
  return loggerInstance;
}

/**
 * Helper functions for logging
 */
export const logger = {
  error: (message: string, meta?: any) => getLogger().error(message, meta),
  warn: (message: string, meta?: any) => getLogger().warn(message, meta),
  info: (message: string, meta?: any) => getLogger().info(message, meta),
  debug: (message: string, meta?: any) => getLogger().debug(message, meta),
};
