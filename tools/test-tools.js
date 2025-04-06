/**
 * Test Tools for WordPress MCP Server
 * 
 * This module provides simple test tools for verifying the server is working.
 */
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register test tools with the MCP server
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Options for registering tools
 * @param {Function} options.registerToolHandler - Function to register a tool handler
 */
export function registerTestTools(server, options = {}) {
  console.error('[Tools] Registering test tools');
  
  const { registerToolHandler } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'ping',
      description: 'Simple ping tool to verify the server is working',
      inputSchema: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            description: 'Optional message to include in the response'
          }
        }
      }
    },
    {
      name: 'server_info',
      description: 'Get information about the server',
      inputSchema: {
        type: 'object',
        properties: {}
      }
    }
  ];
  
  // Register tool definitions with the server
  console.error('[TestTools:DEBUG] Checking for centralized registration method');
  console.error('[TestTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[TestTools:DEBUG] Using centralized registration method');
    console.error('[TestTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] Test tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[TestTools:DEBUG] Falling back to legacy registration method');
    server.setRequestHandler(ListToolsRequestSchema, async () => {
      console.error('[TestTools:DEBUG] Legacy ListToolsRequestSchema handler called');
      return { tools };
    });
  }
  
  // Register individual tool handlers
  if (registerToolHandler) {
    // Register ping tool handler
    registerToolHandler('ping', (args) => {
      console.error('[Tool:ping] Received ping request');
      
      const message = args?.message || 'Hello from WordPress MCP Server!';
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              status: 'success',
              message,
              timestamp: new Date().toISOString(),
              server: 'WordPress MCP Server'
            }, null, 2)
          }
        ]
      };
    });
    
    // Register server_info tool handler
    registerToolHandler('server_info', (args) => {
      console.error('[Tool:server_info] Received server info request');
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              name: 'WordPress MCP Server',
              version: '1.0.0',
              transport: process.env.MCP_TRANSPORT || 'stdio',
              nodeVersion: process.version,
              platform: process.platform,
              uptime: process.uptime(),
              memoryUsage: process.memoryUsage(),
              timestamp: new Date().toISOString()
            }, null, 2)
          }
        ]
      };
    });
  }
}
