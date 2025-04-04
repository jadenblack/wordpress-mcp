#!/usr/bin/env node
/**
 * WordPress MCP Server - Main Entry Point
 * 
 * This is the main entry point for the WordPress MCP Server.
 * It parses command-line arguments and starts the server with the appropriate transport.
 */
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { WordPressMcpServer } from './server.js';
import { startSseServer } from './sse.js';
import minimist from 'minimist';
import path from 'path';
import { fileURLToPath } from 'url';

// Get directory name in ESM
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Parse command line arguments
const argv = minimist(process.argv.slice(2), {
  string: ['transport', 'port', 'config'],
  default: {
    transport: 'stdio',
    port: 3000,
    config: path.join(__dirname, 'config.json')
  },
  alias: {
    t: 'transport',
    p: 'port',
    c: 'config'
  }
});

// Set environment variables based on arguments
process.env.MCP_TRANSPORT = argv.transport;

// Log startup information
console.error('[Main] Starting WordPress MCP Server');
console.error(`[Main] Transport: ${argv.transport}`);
console.error(`[Main] Config: ${argv.config}`);

async function main() {
  try {
    if (argv.transport === 'sse') {
      // Start SSE server
      console.error(`[Main] SSE Port: ${argv.port}`);
      const { close } = startSseServer({
        port: parseInt(argv.port, 10),
        configPath: argv.config
      });
      
      // Handle process termination
      process.on('SIGINT', async () => {
        console.error('[Main] Shutting down...');
        await close();
        process.exit(0);
      });
    } else {
      // Default to stdio
      const transport = new StdioServerTransport();
      const server = new WordPressMcpServer({
        configPath: argv.config
      });
      
      await server.run(transport);
      
      // Handle process termination
      process.on('SIGINT', async () => {
        console.error('[Main] Shutting down...');
        await server.server.close();
        process.exit(0);
      });
    }
  } catch (error) {
    console.error('[Main] Fatal error:', error);
    process.exit(1);
  }
}

main();
