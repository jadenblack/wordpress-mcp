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
 *    - Client sends requests to `/message/{sessionId}` endpoint via POST
 *    - Server responds with "Accepted" (status 202)
 *    - Server sends the actual response via the SSE connection
 */
import express from 'express';
import bodyParser from 'body-parser';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { WordPressMcpServer } from './server.js';
import { CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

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

  // Only parse JSON for routes other than /message
  app.use((req, res, next) => {
    if (!req.path.startsWith('/message/')) {
      bodyParser.json({
        strict: false // Allow more flexible JSON parsing
      })(req, res, next);
    } else {
      next();
    }
  });
  
  // Add error handling for JSON parsing
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      console.error('[SSE] JSON parse error:', err.message);
      return res.status(400).json({ error: 'Invalid JSON in request body' });
    }
    next(err);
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
    
    // Create SSE transport with path parameter instead of query parameter
    const transport = new SSEServerTransport(`/message/${sessionId}`, res);
    
    console.error('[SSE] Transport created, connecting server...');
    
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
      await server.connect(transport);
      console.error(`[SSE] Server connected to transport for session: ${sessionId}`);
    } catch (error) {
      console.error('[SSE] Error connecting server to transport:', error);
      connections.delete(sessionId);
      
      // Don't try to send a response if headers are already sent
      if (!res.headersSent) {
        res.status(500).send('Error establishing SSE connection');
      }
    }
  });

  // Set up message endpoint for client-to-server communication using path parameter
  app.post('/message/:sessionId', async (req, res) => {
    // Extract the session ID from the URL path parameter
    const rawSessionId = req.params.sessionId;
    
    // Extract just the session ID, removing any additional query parameters
    const sessionId = typeof rawSessionId === 'string' 
      ? rawSessionId.split('?')[0].split('&')[0]
      : rawSessionId;
    
    console.error(`[SSE] Received message for session: ${rawSessionId}`);
    console.error(`[SSE] Parsed session ID: ${sessionId}`);
    
    try {
      // Find the connection
      if (!connections.has(sessionId)) {
        console.error(`[SSE] Session ID not found: ${sessionId}`);
        console.error(`[SSE] Known sessions: ${Array.from(connections.keys()).join(', ')}`);
        return res.status(400).json({ error: 'Invalid or expired session' });
      }
      
      const connection = connections.get(sessionId);
      const { transport } = connection;

      console.error('[SSE] Calling handlePostMessage');
      await transport.handlePostMessage(req, res);
      console.error('[SSE] handlePostMessage completed successfully');
    } catch (error) {
      console.error('[SSE] Error handling message:', error);
      
      // If headers haven't been sent yet, send an error response
      if (!res.headersSent) {
        res.status(500).json({ 
          error: 'Error processing request',
          message: error.message
        });
      }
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
