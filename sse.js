/**
 * SSE Server for WordPress MCP Server
 * 
 * This module implements an SSE (Server-Sent Events) server for the WordPress MCP Server,
 * allowing remote access via HTTP/SSE.
 * 
 * The SSE transport follows the MCP protocol specification:
 * 
 * 1. Connection Establishment:
 *    - Client connects to `/sse` endpoint via GET request
 *    - Server creates an SSEServerTransport instance
 *    - Server sends an "endpoint" event with the session ID
 * 
 * 2. Message Exchange:
 *    - Client sends requests to `/message?sessionId={id}` endpoint via POST
 *    - Server responds with "Accepted" (status 202)
 *    - Server sends the actual response via the SSE connection
 * 
 * 3. Key Implementation Notes:
 *    - The `/message` endpoint must not use body-parser middleware
 *    - The correct method name for calling tools is `tools/call`
 *    - The session ID must be included in the request URL
 */
import express from 'express';
import bodyParser from 'body-parser';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { WordPressMcpServer } from './server.js';

/**
 * Start an SSE server for the WordPress MCP Server
 * @param {Object} options - Configuration options
 * @param {number} options.port - Port to listen on (default: 3000)
 * @param {string} options.configPath - Path to the configuration file
 * @returns {Object} Object with close method to shut down the server
 */
export function startSseServer(options = {}) {
  const { port = 3000, configPath } = options;

  const app = express();

  // Don't use body-parser for the /message endpoint
  // Only parse JSON for other routes
  app.use((req, res, next) => {
    if (req.path !== '/message') {
      bodyParser.json()(req, res, next);
    } else {
      next();
    }
  });

  // Create the WordPress MCP server
  const server = new WordPressMcpServer({ configPath });
  let transport;

  // Set up SSE endpoint
  app.get('/sse', async (req, res) => {
    console.error('[SSE] Received connection');

    // Create SSE transport
    transport = new SSEServerTransport('/message', res);

    // Connect the server to the transport
    await server.connect(transport);  // Use connect() instead of run()
  });

  // Set up message endpoint for client-to-server communication
  app.post('/message', async (req, res) => {
    console.error('[SSE] Received message');
    console.error('[SSE] Session ID in query:', req.query.sessionId);
    console.error('[SSE] Content-Type:', req.headers['content-type']);

    if (!transport) {
      return res.status(400).json({ error: 'No active SSE connection' });
    }

    try {
      console.error('[SSE] Calling handlePostMessage');
      await transport.handlePostMessage(req, res);
      console.error('[SSE] handlePostMessage completed successfully');
    } catch (error) {
      console.error('[SSE] Error handling message:', error);
      // Don't send a response here as handlePostMessage will handle it
    }
  });

  // Start the Express server
  const httpServer = app.listen(port, () => {
    console.error(`[SSE] Server listening on port ${port}`);
  });
  
  // Return cleanup function
  return {
    close: async () => {
      httpServer.close();
      if (transport) {
        await server.server.close();
      }
    }
  };
}
