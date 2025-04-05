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
 */
import express from 'express';
import bodyParser from 'body-parser';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { WordPressMcpServer } from './server.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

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

  // Store active connections
  const connections = new Map();

  // Set up SSE endpoint
  app.get('/sse', async (req, res) => {
    console.error('[SSE] Received connection');

    // Create a unique session ID
    const sessionId = Math.random().toString(36).substring(2, 15);
    console.error(`[SSE] Created session: ${sessionId}`);

    // Create a new server instance for this connection
    const server = new WordPressMcpServer({ configPath });
    
    // Create SSE transport - let it handle the headers
    const transport = new SSEServerTransport(`/message?sessionId=${sessionId}`, res);
    
    // Store the connection
    connections.set(sessionId, { server, transport, res });

    // Handle client disconnect
    req.on('close', () => {
      console.error(`[SSE] Client disconnected: ${sessionId}`);
      
      // Clean up the connection
      if (connections.has(sessionId)) {
        const connection = connections.get(sessionId);
        connection.server.server.close().catch(console.error);
        connections.delete(sessionId);
      }
    });

    try {
      // Connect the server to the transport
      // This will set up the headers and start the SSE connection
      await server.connect(transport);
    } catch (error) {
      console.error('[SSE] Error connecting server to transport:', error);
      if (!res.headersSent) {
        res.status(500).send('Error establishing SSE connection');
      } else {
        res.end();
      }
      connections.delete(sessionId);
    }
  });

  // Set up message endpoint for client-to-server communication
  app.post('/message', async (req, res) => {
    const sessionId = req.query.sessionId;
    console.error(`[SSE] Received message for session: ${sessionId}`);
    
    if (!sessionId || !connections.has(sessionId)) {
      return res.status(400).json({ error: 'Invalid or expired session' });
    }
    
    const { transport } = connections.get(sessionId);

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
      // Close the HTTP server
      httpServer.close();
      
      // Close all active connections
      for (const [sessionId, connection] of connections.entries()) {
        try {
          console.error(`[SSE] Closing connection: ${sessionId}`);
          await connection.server.server.close();
        } catch (error) {
          console.error(`[SSE] Error closing connection ${sessionId}:`, error);
        }
      }
      
      // Clear the connections map
      connections.clear();
    }
  };
}
