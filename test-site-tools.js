#!/usr/bin/env node
/**
 * Test Site Management Tools for WordPress MCP Server
 * 
 * This script tests the site management tools of the WordPress MCP Server.
 * It can be used to test both stdio and SSE transport modes.
 */
import minimist from 'minimist';
import { spawn } from 'child_process';
import fetch from 'node-fetch';
import EventSource from 'eventsource';

// Parse command line arguments
const argv = minimist(process.argv.slice(2), {
  string: ['url', 'transport'],
  default: {
    transport: 'stdio',
    url: 'http://localhost:3000'
  }
});

/**
 * Test site management tools via stdio
 * 
 * @returns {Promise<void>} A promise that resolves when the test is complete
 */
async function testStdioTransport() {
  console.log('Testing site management tools via stdio transport');
  
  // Spawn the server process
  const server = spawn('node', ['index.js', '--transport=stdio'], {
    stdio: ['pipe', 'pipe', process.stderr],
    cwd: process.cwd()
  });
  
  // Set up communication with the server
  const stdin = server.stdin;
  const stdout = server.stdout;
  
  // Handle server output
  stdout.on('data', (data) => {
    const message = data.toString();
    console.log(`[Server] ${message}`);
    
    try {
      // Try to parse the message as JSON
      const json = JSON.parse(message);
      console.log('[Server] Parsed message:', JSON.stringify(json, null, 2));
    } catch (error) {
      // Ignore parsing errors
    }
  });
  
  // Helper function to send a message to the server
  const sendMessage = (method, params) => {
    const message = {
      jsonrpc: '2.0',
      id: Math.floor(Math.random() * 1000000),
      method,
      params
    };
    
    console.log(`[Client] Sending message: ${JSON.stringify(message)}`);
    stdin.write(JSON.stringify(message) + '\n');
  };
  
  // Wait for the server to start
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  try {
    // Test list_sites
    console.log('\n--- Testing list_sites ---');
    sendMessage('tools/call', {
      name: 'list_sites',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test add_site
    console.log('\n--- Testing add_site ---');
    sendMessage('tools/call', {
      name: 'add_site',
      arguments: {
        name: 'Test Site',
        url: 'https://example.com',
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false
      }
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test list_sites again
    console.log('\n--- Testing list_sites again ---');
    sendMessage('tools/call', {
      name: 'list_sites',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test select_site
    console.log('\n--- Testing select_site ---');
    sendMessage('tools/call', {
      name: 'select_site',
      arguments: {
        id: 'REPLACE_WITH_ACTUAL_ID' // Replace with the actual ID from the list_sites response
      }
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test get_active_site
    console.log('\n--- Testing get_active_site ---');
    sendMessage('tools/call', {
      name: 'get_active_site',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test remove_site
    console.log('\n--- Testing remove_site ---');
    sendMessage('tools/call', {
      name: 'remove_site',
      arguments: {
        id: 'REPLACE_WITH_ACTUAL_ID' // Replace with the actual ID from the list_sites response
      }
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test list_sites again
    console.log('\n--- Testing list_sites again ---');
    sendMessage('tools/call', {
      name: 'list_sites',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
  } finally {
    // Close the server
    console.log('\n--- Closing server ---');
    server.kill();
  }
}

/**
 * Test site management tools via SSE
 * 
 * @param {string} baseUrl - The base URL of the SSE server
 * @returns {Promise<void>} A promise that resolves when the test is complete
 */
async function testSseTransport(baseUrl) {
  console.log(`Testing site management tools via SSE transport at ${baseUrl}`);
  
  // Connect to SSE endpoint
  const eventSource = new EventSource(`${baseUrl}/sse`);
  let sessionId;
  
  eventSource.onopen = () => {
    console.log('[Client] Connected to SSE server');
  };
  
  // Listen for the endpoint event which contains the session ID
  eventSource.addEventListener('endpoint', (event) => {
    console.log('[Client] Received endpoint event:', event.data);
    try {
      // Extract session ID from the path
      const urlPath = event.data;
      const sessionIdMatch = urlPath.match(/sessionId=([^&]+)/);
      if (sessionIdMatch && sessionIdMatch[1]) {
        sessionId = sessionIdMatch[1];
        console.log('[Client] Session ID:', sessionId);
      } else {
        console.error('[Client] Could not extract session ID from path:', urlPath);
      }
    } catch (error) {
      console.error('[Client] Error parsing endpoint:', error);
    }
  });
  
  eventSource.onmessage = (event) => {
    console.log('[Server] Received message:', event.data);
    try {
      const data = JSON.parse(event.data);
      console.log('[Server] Parsed message:', JSON.stringify(data, null, 2));
    } catch (error) {
      console.log('[Server] Could not parse message as JSON');
    }
  };
  
  eventSource.onerror = (error) => {
    console.error('[Client] SSE error:', error);
  };
  
  // Helper function to send a message to the server
  const sendMessage = async (method, params) => {
    if (!sessionId) {
      throw new Error('No session ID available');
    }
    
    const message = {
      jsonrpc: '2.0',
      id: Math.floor(Math.random() * 1000000),
      method,
      params
    };
    
    console.log(`[Client] Sending message: ${JSON.stringify(message)}`);
    
    const response = await fetch(`${baseUrl}/message?sessionId=${sessionId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(message)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status} ${response.statusText}`);
    }
    
    const text = await response.text();
    console.log('[Client] Response:', text);
  };
  
  // Wait for connection and session ID
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  if (!sessionId) {
    console.error('[Client] No session ID received from server');
    eventSource.close();
    return;
  }
  
  try {
    // Test list_sites
    console.log('\n--- Testing list_sites ---');
    await sendMessage('tools/call', {
      name: 'list_sites',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test add_site
    console.log('\n--- Testing add_site ---');
    await sendMessage('tools/call', {
      name: 'add_site',
      arguments: {
        name: 'Test Site',
        url: 'https://example.com',
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false
      }
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test list_sites again
    console.log('\n--- Testing list_sites again ---');
    await sendMessage('tools/call', {
      name: 'list_sites',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test select_site
    console.log('\n--- Testing select_site ---');
    await sendMessage('tools/call', {
      name: 'select_site',
      arguments: {
        id: 'REPLACE_WITH_ACTUAL_ID' // Replace with the actual ID from the list_sites response
      }
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test get_active_site
    console.log('\n--- Testing get_active_site ---');
    await sendMessage('tools/call', {
      name: 'get_active_site',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test remove_site
    console.log('\n--- Testing remove_site ---');
    await sendMessage('tools/call', {
      name: 'remove_site',
      arguments: {
        id: 'REPLACE_WITH_ACTUAL_ID' // Replace with the actual ID from the list_sites response
      }
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test list_sites again
    console.log('\n--- Testing list_sites again ---');
    await sendMessage('tools/call', {
      name: 'list_sites',
      arguments: {}
    });
    
    // Wait for the response
    await new Promise(resolve => setTimeout(resolve, 1000));
  } catch (error) {
    console.error('[Client] Error:', error);
  } finally {
    // Close the connection
    console.log('\n--- Closing connection ---');
    eventSource.close();
  }
}

/**
 * Main function
 */
async function main() {
  try {
    if (argv.transport === 'stdio') {
      await testStdioTransport();
    } else if (argv.transport === 'sse') {
      await testSseTransport(argv.url);
    } else {
      console.error(`Unknown transport: ${argv.transport}`);
      process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// Run the main function
main();
