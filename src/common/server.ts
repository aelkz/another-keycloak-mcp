/**
 * MCP Server implementation
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import type { ServerConfig } from '../types/index.js';
import { KeycloakService } from '../services/keycloak.js';
import { logger } from '../utils/logger.js';
import { TOOLS, getToolByName } from '../tools/index.js';
import { APP_NAME, APP_VERSION } from './constants.js';

/**
 * Create and configure the MCP server
 */
export async function createMCPServer(config: ServerConfig): Promise<Server> {
  // Create Keycloak service
  const keycloakService = new KeycloakService(config);

  // Test connection and authenticate
  logger.info('Testing connection to Keycloak...');
  const connected = await keycloakService.testConnection();

  if (!connected) {
    throw new Error('Failed to connect to Keycloak. Please check your configuration.');
  }

  // Log server version
  await keycloakService.logServerVersion();

  // Create MCP server
  const server = new Server(
    {
      name: APP_NAME,
      version: APP_VERSION,
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Register list tools handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    logger.debug('Listing available tools');

    // Helper function to unwrap Zod wrapper types to get the core type
    const unwrapZodType = (zodType: any): any => {
      let current = zodType;
      // Unwrap all wrapper types: ZodOptional, ZodDefault, ZodEffects, etc.
      while (current._def && (
        current._def.typeName === 'ZodOptional' ||
        current._def.typeName === 'ZodDefault' ||
        current._def.typeName === 'ZodEffects'
      )) {
        if (current._def.typeName === 'ZodOptional' && current._def.innerType) {
          current = current._def.innerType;
        } else if (current._def.typeName === 'ZodDefault' && current._def.innerType) {
          current = current._def.innerType;
        } else if (current._def.typeName === 'ZodEffects' && current._def.schema) {
          current = current._def.schema;
        } else {
          break;
        }
      }
      return current;
    };

    // Helper function to determine if a field is optional
    const isOptionalField = (zodType: any): boolean => {
      let current = zodType;
      while (current._def) {
        if (current._def.typeName === 'ZodOptional' || current._def.typeName === 'ZodDefault') {
          return true;
        }
        if (current._def.typeName === 'ZodEffects' && current._def.schema) {
          current = current._def.schema;
        } else {
          break;
        }
      }
      return false;
    };

    // Helper function to get JSON schema type from Zod type
    const getJsonSchemaType = (zodType: any): string => {
      const unwrapped = unwrapZodType(zodType);
      const typeName = unwrapped._def?.typeName;

      switch (typeName) {
        case 'ZodString': return 'string';
        case 'ZodNumber': return 'number';
        case 'ZodBoolean': return 'boolean';
        case 'ZodObject': return 'object';
        case 'ZodArray': return 'array';
        case 'ZodRecord': return 'object';
        default: return 'string';
      }
    };

    // Helper function to get description from Zod type
    const getDescription = (zodType: any): string => {
      if (zodType.description) return zodType.description;

      let current = zodType;
      while (current._def) {
        if (current._def.description) return current._def.description;
        if (current._def.innerType) {
          current = current._def.innerType;
        } else if (current._def.schema) {
          current = current._def.schema;
        } else {
          break;
        }
      }
      return '';
    };

    return {
      tools: TOOLS.map(tool => {
        try {
          // Unwrap ZodEffects (from .refine(), .transform(), etc.) to get the underlying schema
          let schema = tool.inputSchema;
          while (schema._def && schema._def.typeName === 'ZodEffects') {
            schema = schema._def.schema;
          }

          // Check if schema has shape property (it's a Zod object)
          if (!schema || !schema.shape) {
            logger.warn(`Tool ${tool.name} has invalid inputSchema - no shape property`);
            return {
              name: tool.name,
              description: tool.description,
              inputSchema: {
                type: 'object',
                properties: {},
                required: [],
              },
            };
          }

          return {
            name: tool.name,
            description: tool.description,
            inputSchema: {
              type: 'object',
              properties: Object.fromEntries(
                Object.entries(schema.shape).map(([key, value]: [string, any]) => [
                  key,
                  {
                    type: getJsonSchemaType(value),
                    description: getDescription(value),
                  },
                ])
              ),
              required: Object.entries(schema.shape)
                .filter(([_, value]: [string, any]) => !isOptionalField(value))
                .map(([key]) => key),
            },
          };
        } catch (error) {
          logger.error(`Error processing tool ${tool.name}:`, error);
          return {
            name: tool.name,
            description: tool.description,
            inputSchema: {
              type: 'object',
              properties: {},
              required: [],
            },
          };
        }
      }),
    };
  });

  // Register call tool handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    logger.info(`Tool called: ${name}`);
    logger.debug(`Tool arguments:`, args);

    try {
      const tool = getToolByName(name);

      if (!tool) {
        throw new Error(`Unknown tool: ${name}`);
      }

      // Execute the tool
      const result = await tool.handler(keycloakService, config, args || {});

      logger.info(`Tool ${name} executed successfully`);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      logger.error(`Tool ${name} failed:`, error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                error: errorMessage,
                tool: name,
                stack: config.operationMode === 'development' ? errorStack : undefined,
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

/**
 * Start the MCP server with stdio transport
 */
export async function startStdioServer(config: ServerConfig): Promise<void> {
  const server = await createMCPServer(config);

  const transport = new StdioServerTransport();
  await server.connect(transport);

  logger.info(`${APP_NAME} v${APP_VERSION} started with stdio transport`);
  logger.info(`Operation mode: ${config.operationMode}`);
  logger.info(`Read-only mode: ${config.readOnlyMode}`);
  logger.info(`Connected to Keycloak: ${config.keycloak.url}`);
  logger.info(`Realm: ${config.keycloak.realm}`);
}
