#!/usr/bin/env node
/**
 * Test List Plugins Tool via SSE
 * 
 * This script tests the list_plugins tool of the WordPress MCP Server using SSE transport.
 * It provides detailed logging to help diagnose issues with the tool.
 * 
 * Usage:
 *   node test-list-plugins-sse.js [--url=http://localhost:3000] [--site_id=your-site-id]
 */
import fetch from 'node-fetch';
import EventSource from 'eventsource';
import minimist from 'minimist';

// Parse command line arguments
const argv = minimist(process.argv.slice(2), {
  string: ['url', 'site_id', 'status'],
  default: {
    url: 'http://localhost:3000',
    site_id: '7e4add2f-3e1a-4faa-9a60-90de2ee11cbd',
    status: 'all'
  }
});

/**
 * Test the list_plugins tool via SSE
 * @param {string} baseUrl - The base URL of the SSE server
 * @param {string} siteId - The WordPress site ID
 * @param {string} status - Plugin status filter (all, active, inactive)
 * @returns {Promise<void>} A promise that resolves when the test is complete
 */
async function testListPlugins(baseUrl, siteId, status) {
  console.log(`Testing list_plugins tool via SSE at ${baseUrl}`);
  console.log(`Site ID: ${siteId}`);
  console.log(`Status filter: ${status}`);
  
  // Connect to SSE endpoint
  const eventSource = new EventSource(`${baseUrl}/sse`);
  let sessionId;
  let responseReceived = false;
  
  // Handle the SSE connection open event
  eventSource.onopen = () => {
    console.log('Connected to SSE server');
  };
  
  // Handle the endpoint event which contains the session ID
  eventSource.addEventListener('endpoint', (event) => {
    console.log('Received endpoint event:', event.data);
    try {
      // Extract session ID from the path
      const urlPath = event.data;
      let extractedSessionId;
      
      // Try to extract from path parameter format (/message/{sessionId})
      const pathMatch = urlPath.match(/\/message\/([^/?&]+)/);
      if (pathMatch && pathMatch[1]) {
        extractedSessionId = pathMatch[1];
      } else {
        // Fall back to query parameter format (/message?sessionId={sessionId})
        try {
          const url = new URL(urlPath, 'http://example.com');
          extractedSessionId = url.searchParams.get('sessionId');
        } catch (urlError) {
          // If URL parsing fails, fall back to regex extraction
          const matches = Array.from(urlPath.matchAll(/sessionId=([^&?]+)/g));
          if (matches.length > 0) {
            extractedSessionId = matches[matches.length - 1][1];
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
  
  // Handle regular SSE messages
  eventSource.onmessage = (event) => {
    console.log('Received message:', event.data);
    try {
      const data = JSON.parse(event.data);
      
      // Check if this is a response to our list_plugins request
      if (data.id === 'list-plugins') {
        responseReceived = true;
        
        console.log('\n=== LIST PLUGINS RESPONSE ===');
        console.log(JSON.stringify(data, null, 2));
        
        // Process the response
        if (data.result && data.result.status === 'success') {
          if (data.result.plugins && Array.isArray(data.result.plugins)) {
            console.log(`\nFound ${data.result.plugins.length} plugins:`);
            data.result.plugins.forEach((plugin, index) => {
              console.log(`${index + 1}. ${plugin.name} (${plugin.status})`);
            });
          } else {
            console.log('\nNo plugins array in the response:');
            console.log(JSON.stringify(data.result, null, 2));
          }
        } else if (data.error) {
          console.error('\nError in response:');
          console.error(JSON.stringify(data.error, null, 2));
        }
        
        // Close the connection after receiving the response
        setTimeout(() => {
          eventSource.close();
          console.log('Connection closed');
        }, 500);
      }
    } catch (error) {
      console.log('Error processing message:', error);
    }
  };
  
  // Handle SSE connection errors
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
    // Send a request to list plugins
    console.log('Sending list_plugins request...');
    
    const response = await fetch(`${baseUrl}/message?sessionId=${sessionId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 'list-plugins',
        method: 'tools/call',
        params: {
          name: 'list_plugins',
          arguments: {
            site_id: siteId,
            status: status
          }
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
      console.log('\nDirect Response (JSON):');
      console.log(JSON.stringify(result, null, 2));
    } else {
      const text = await response.text();
      console.log('\nDirect Response (Text):');
      console.log(text);
      
      console.log('\nWaiting for SSE messages...');
    }
    
    // Wait for the response to come through the SSE connection
    let timeoutCounter = 0;
    while (!responseReceived && timeoutCounter < 10) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      timeoutCounter++;
      console.log(`Waiting for response... (${timeoutCounter}/10)`);
    }
    
    if (!responseReceived) {
      console.error('Timed out waiting for response');
      eventSource.close();
    }
    
  } catch (error) {
    console.error('Error:', error);
    eventSource.close();
  }
}

// Main function
async function main() {
  try {
    await testListPlugins(argv.url, argv.site_id, argv.status);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// Run the main function
main();
