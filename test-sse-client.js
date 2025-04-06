#!/usr/bin/env node
/**
 * Test SSE Client for WordPress MCP Server
 * 
 * This script tests the SSE transport mode of the WordPress MCP Server.
 */
import fetch from 'node-fetch';
import EventSource from 'eventsource';
import minimist from 'minimist';

// Parse command line arguments
const argv = minimist(process.argv.slice(2), {
  string: ['url', 'tool'],
  default: {
    url: 'http://localhost:3000',
    tool: 'ping'
  }
});

/**
 * Call an MCP tool via SSE
 * @param {string} baseUrl - The base URL of the SSE server
 * @param {string} tool - The tool to call
 * @param {Object} params - The tool parameters
 * @returns {Promise<void>} A promise that resolves when the test is complete
 */
async function testSseServer(baseUrl, tool, params = {}) {
  console.log(`Testing SSE server at ${baseUrl}`);
  console.log(`Calling tool: ${tool}`);
  console.log('Params:', params);
  
  // Connect to SSE endpoint
  const eventSource = new EventSource(`${baseUrl}/sse`);
  let sessionId;
  
  /**
   * Handle the SSE connection open event
   * This is fired when the connection to the SSE server is established
   */
  eventSource.onopen = () => {
    console.log('Connected to SSE server');
  };
  
  /**
   * Handle the endpoint event which contains the session ID
   * 
   * The SSE server sends an "endpoint" event when the connection is established.
   * This event contains the path to the message endpoint and the session ID.
   * The session ID is required for all subsequent requests to the server.
   * 
   * Format: "/message/{sessionId}" (path parameter format)
   * Old format: "/message?sessionId={sessionId}" (query parameter format)
   */
  eventSource.addEventListener('endpoint', (event) => {
    console.log('Received endpoint event:', event.data);
    try {
      // The event.data is just a path, not a complete URL
      const urlPath = event.data;
      
      // Extract session ID from the path
      let extractedSessionId;
      
      // First, try to extract from path parameter format (/message/{sessionId})
      const pathMatch = urlPath.match(/\/message\/([^/?&]+)/);
      if (pathMatch && pathMatch[1]) {
        extractedSessionId = pathMatch[1];
        console.log('Extracted session ID from path parameter:', extractedSessionId);
      } else {
        // Fall back to query parameter format (/message?sessionId={sessionId})
        try {
          // Try to parse as a URL path with parameters
          const url = new URL(urlPath, 'http://example.com');
          extractedSessionId = url.searchParams.get('sessionId');
          console.log('Extracted session ID from query parameter:', extractedSessionId);
        } catch (urlError) {
          // If URL parsing fails, fall back to regex extraction
          console.log('URL parsing failed, falling back to regex extraction');
          
          // Extract the last sessionId parameter in case there are multiple
          const matches = Array.from(urlPath.matchAll(/sessionId=([^&?]+)/g));
          if (matches.length > 0) {
            // Use the last match if there are multiple
            extractedSessionId = matches[matches.length - 1][1];
            console.log('Extracted session ID using regex:', extractedSessionId);
          }
        }
      }
      
      if (extractedSessionId) {
        sessionId = extractedSessionId;
        console.log('Session ID:', sessionId);
      } else {
        console.error('Could not extract session ID from path:', urlPath);
      }
    } catch (error) {
      console.error('Error parsing endpoint:', error);
    }
  });
  
  /**
   * Handle regular SSE messages
   * 
   * These are JSON-RPC responses from the server, typically containing
   * the result of a tool call or an error message.
   */
  eventSource.onmessage = (event) => {
    console.log('Received message:', event.data);
    try {
      const data = JSON.parse(event.data);
      console.log('Parsed message:', JSON.stringify(data, null, 2));
    } catch (error) {
      console.log('Could not parse message as JSON');
    }
  };
  
  /**
   * Handle SSE connection errors
   * 
   * This is fired when there's an error with the SSE connection,
   * such as a network error or server error.
   */
  eventSource.onerror = (error) => {
    console.error('SSE error:', error);
  };
  
  // Wait for connection and session ID
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  if (!sessionId) {
    console.error('No session ID received from server');
    eventSource.close();
    return;
  }
  
  try {
    // Send a message to the server with the session ID
    // Using the new path parameter format: /message/{sessionId}
    console.log('Sending request to server...');
    console.log(`Request URL: ${baseUrl}/message?sessionId=${sessionId}`);
    
    const response = await fetch(`${baseUrl}/message?sessionId=${sessionId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: '1',
        method: 'tools/call',
        params: {
          name: tool,
          arguments: params
        }
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status} ${response.statusText}`);
    }
    
    // Check the content type to determine how to parse the response
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const result = await response.json();
      console.log('\nResponse (JSON):');
      console.log(JSON.stringify(result, null, 2));
    } else {
      const text = await response.text();
      console.log('\nResponse (Text):');
      console.log(text);
      
      // The response is "Accepted", which means the request was processed
      // The actual response will come through the SSE connection
      console.log('\nWaiting for SSE messages...');
    }
    
    // Keep the connection open for a bit to receive any additional messages
    await new Promise(resolve => setTimeout(resolve, 2000));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    // Close the connection
    eventSource.close();
    console.log('Connection closed');
  }
}

// Main function
async function main() {
  try {
    // Call the specified tool
    await testSseServer(
      argv.url,
      argv.tool,
      argv.params ? JSON.parse(argv.params) : {}
    );
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// Run the main function
main();
