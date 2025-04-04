/**
 * Test Tools for WordPress MCP Server
 * 
 * This module provides simple test tools for verifying the server is working.
 */
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register test tools with the MCP server
 * @param {Server} server - The MCP server instance
 */
export function registerTestTools(server) {
  console.error('[Tools] Registering test tools');
  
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
  
  // Register the ListToolsRequestSchema handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools };
  });
  
  // Register the CallToolRequestSchema handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    
    if (name === 'ping') {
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
    }
    
    if (name === 'server_info') {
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
    }
    
    throw new Error(`Unknown tool: ${name}`);
  });
}
