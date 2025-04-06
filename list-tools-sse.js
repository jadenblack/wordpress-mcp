#!/usr/bin/env node
/**
 * Tool Listing Script for WordPress MCP Server (SSE Version)
 * 
 * This script connects to the WordPress MCP Server via SSE transport
 * and lists all registered tools.
 * 
 * Usage:
 *   node list-tools-sse.js [--url=http://localhost:3000]
 */

import fetch from 'node-fetch';
import EventSource from 'eventsource';
import minimist from 'minimist';

// Parse command line arguments
const argv = minimist(process.argv.slice(2), {
  string: ['url'],
  default: {
    url: 'http://localhost:3000'
  }
});

/**
 * List all tools via SSE
 * @param {string} baseUrl - The base URL of the SSE server
 * @returns {Promise<void>} A promise that resolves when the operation is complete
 */
async function listTools(baseUrl) {
  console.log(`Connecting to MCP server at ${baseUrl} via SSE`);
  
  // Connect to SSE endpoint
  const eventSource = new EventSource(`${baseUrl}/sse`);
  let sessionId;
  let toolsReceived = false;
  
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
    try {
      const data = JSON.parse(event.data);
      
      // Check if this is a response to our listTools request
      if (data.id === 'list-tools' && data.result && data.result.tools) {
        toolsReceived = true;
        const tools = data.result.tools;
        
        // Display tools
        console.log('\n=== REGISTERED TOOLS ===');
        console.log(`Total tools: ${tools.length}`);
        
        // Group tools by category (based on name prefix)
        const toolsByCategory = {};
        
        for (const tool of tools) {
          // Try to determine category from tool name
          let category = 'other';
          
          if (tool.name.startsWith('list_') || 
              tool.name.startsWith('get_') || 
              tool.name.startsWith('create_') || 
              tool.name.startsWith('update_') || 
              tool.name.startsWith('delete_')) {
            
            const parts = tool.name.split('_');
            if (parts.length > 1) {
              category = parts[1];
              // Handle special cases
              if (category === 'post' || category === 'posts') category = 'post';
              if (category === 'page' || category === 'pages') category = 'page';
              if (category === 'theme' || category === 'themes') category = 'theme';
              if (category === 'plugin' || category === 'plugins') category = 'plugin';
            }
          }
          
          // Add to category
          if (!toolsByCategory[category]) {
            toolsByCategory[category] = [];
          }
          toolsByCategory[category].push(tool);
        }
        
        // Display tools by category
        for (const [category, categoryTools] of Object.entries(toolsByCategory)) {
          console.log(`\n== ${category.toUpperCase()} TOOLS (${categoryTools.length}) ==`);
          categoryTools.forEach(tool => {
            console.log(`- ${tool.name}: ${tool.description || 'No description'}`);
          });
        }
        
        // Display raw tool names for easy reference
        console.log('\n=== ALL TOOL NAMES ===');
        console.log(tools.map(t => t.name).join('\n'));
        
        // Close the connection after receiving the tools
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
    // Send a request to list tools
    console.log('Requesting tool list...');
    
    const response = await fetch(`${baseUrl}/message?sessionId=${sessionId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 'list-tools',
        method: 'tools/list',
        params: {}
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status} ${response.statusText}`);
    }
    
    // Wait for the response to come through the SSE connection
    console.log('Request sent, waiting for response...');
    
    // Wait for tools to be received or timeout
    let timeoutCounter = 0;
    while (!toolsReceived && timeoutCounter < 10) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      timeoutCounter++;
    }
    
    if (!toolsReceived) {
      console.error('Timed out waiting for tools response');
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
    await listTools(argv.url);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// Run the main function
main();