# Testing the WordPress MCP Server

This document provides information on how to test the WordPress MCP Server using various methods.

## Table of Contents

- [Testing the WordPress MCP Server](#testing-the-wordpress-mcp-server)
  - [Table of Contents](#table-of-contents)
  - [Basic Testing](#basic-testing)
  - [Feature-Specific Testing](#feature-specific-testing)
    - [Theme Management Testing](#theme-management-testing)
    - [Plugin Management Testing](#plugin-management-testing)
    - [Site Management Testing](#site-management-testing)
  - [SSE Transport Testing](#sse-transport-testing)
    - [Using the Test Script](#using-the-test-script)
    - [Manual SSE Testing](#manual-sse-testing)
    - [SSE Debugging](#sse-debugging)
  - [Manual Testing](#manual-testing)
  - [Integration Testing](#integration-testing)
  - [Troubleshooting](#troubleshooting)
    - [Common Issues](#common-issues)
    - [Debugging](#debugging)
    - [Getting Help](#getting-help)

## Basic Testing

The `test.js` script provides a basic test of the MCP server functionality:

```bash
node test.js
```

This script:
- Starts the server process
- Connects to it using the MCP client
- Lists available tools
- Executes the basic `ping` and `server_info` tools
- Disconnects and terminates the server

This is useful for verifying that the server is running correctly and that the basic MCP protocol is working.

## Feature-Specific Testing

The project includes specialized test scripts for specific features:

### Theme Management Testing

```bash
node test-theme-tools.js
```

This script tests the theme management tools by:
- Starting the server
- Connecting to it
- Checking for theme management tools
- Getting the active site
- Listing themes
- Searching for themes
- Getting theme details

### Plugin Management Testing

```bash
node test-plugin-tools.js
```

Similar to the theme tools test, this script tests plugin management functionality.

### Site Management Testing

```bash
node test-site-tools.js
```

This script tests site management functionality.

## SSE Transport Testing

The WordPress MCP Server supports two transport modes: stdio (default) and SSE (Server-Sent Events). The SSE transport allows for remote access to the server via HTTP.

### Using the Test Script

The easiest way to test the SSE transport is to use the provided test script:

```bash
./test-sse.sh
```

This script:
1. Checks if the server is already running on port 3000
2. Starts the server in SSE mode if it's not already running
3. Runs the test client with the ping tool
4. Runs the test client with the list_sites tool
5. Stops the server if it was started by the script

### Manual SSE Testing

You can also test the SSE transport manually:

1. Start the server in SSE mode:
   ```bash
   npm run start:sse
   ```

2. Run the test client with a specific tool:
   ```bash
   node test-sse-client.js --tool=ping --params='{"message":"Hello!"}'
   ```

3. Test with other tools:
   ```bash
   node test-sse-client.js --tool=list_sites
   node test-sse-client.js --tool=get_site --params='{"id":"site-1"}'
   ```

### SSE Debugging

If you encounter issues with the SSE transport, you can use the debug-sse.js script to get more detailed information:

```bash
node debug-sse.js
```

This script starts a simple SSE server with detailed logging of all operations.

## Manual Testing

For more comprehensive testing:

1. Start the server:
   ```bash
   npm start
   ```

2. Add a WordPress site using the `add_site` tool:
   ```json
   {
     "name": "My WordPress Site",
     "url": "https://example.com",
     "username": "admin",
     "applicationPassword": "XXXX XXXX XXXX XXXX XXXX XXXX"
   }
   ```

3. Test various tools manually:
   - List posts: `list_posts`
   - Create a post: `create_post`
   - List users: `list_users`
   - etc.

## Integration Testing

Since this is an MCP server, you can also test it by integrating it with AI assistants:

1. Add it to your MCP settings file:
   ```json
   {
     "mcpServers": {
       "wordpress": {
         "command": "node",
         "args": ["/path/to/wordpress-mcp/index.js"],
         "env": {},
         "disabled": false,
         "autoApprove": []
       }
     }
   }
   ```

2. Restart your AI assistant
3. Ask the AI to interact with your WordPress sites through the MCP server

## Troubleshooting

### Common Issues

1. **Connection Refused**: Make sure the server is running and listening on the expected port.
2. **Authentication Errors**: Verify that the WordPress site credentials are correct.
3. **Permission Errors**: Ensure the WordPress user has the necessary permissions.
4. **Missing Dependencies**: Check that all required npm packages are installed.

### Debugging

For more detailed debugging:

1. Enable verbose logging:
   ```bash
   DEBUG=* npm start
   ```

2. Check the server logs:
   ```bash
   cat server.log
   ```

3. For SSE issues, use the debug-sse.js script as mentioned above.

### Getting Help

If you encounter issues that you can't resolve, please:

1. Check the existing issues on GitHub
2. Create a new issue with detailed information about the problem
3. Include relevant logs and error messages
