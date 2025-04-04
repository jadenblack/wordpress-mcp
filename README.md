# WordPress MCP Server

A Model Context Protocol (MCP) server for interacting with WordPress sites via the WordPress REST API.

## Documentation

- [Roadmap](ROADMAP.md) - Project requirements and implementation plan
- [Transports](TRANSPORTS.md) - Detailed information about the transport layer
- [WordPress API](WORDPRESS-API.md) - Documentation for the WordPress API client

## Features

- Connect to multiple WordPress sites
- Manage WordPress content (posts, pages, media)
- Handle users and permissions
- Manage plugins and themes
- Access WordPress settings
- Support for both local (stdio) and remote (HTTP) access

## Installation

```bash
# Clone the repository
git clone https://github.com/your-org/wordpress-mcp.git
cd wordpress-mcp

# Install dependencies
npm install
```

## Usage

### Local Mode (stdio)

```bash
# Start the server in stdio mode (default)
npm start
```

### Remote Mode (SSE)

```bash
# Start the server in SSE mode
npm run start:sse

# Or with custom port
node index.js --transport=sse --port=3000
```

### Command-line Options

- `--transport` or `-t`: Transport type (`stdio` or `sse`, default: `stdio`)
- `--port` or `-p`: HTTP port for SSE transport (default: `3000`)
- `--config` or `-c`: Path to configuration file (default: `./config.json`)

## Testing

### Unit Tests

The project uses Jest for unit testing. To run the tests:

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run full test suite with coverage report
npm run test:full
```

### Testing SSE Mode

To test the SSE transport mode, you can use the included test client:

```bash
# Install the eventsource package for SSE client support
npm install eventsource

# Run the test client
node test-sse-client.js

# Or with custom URL and tool
node test-sse-client.js --url=http://localhost:3000 --tool=ping
```

### Testing Site Management Tools

To test the site management tools, you can use the included test script:

```bash
# Test with stdio transport
npm run test:site-tools

# Test with SSE transport
npm run test:site-tools:sse

# Or run directly with options
node test-site-tools.js --transport=stdio
node test-site-tools.js --transport=sse --url=http://localhost:3000
```

This script will test the following site management tools:
- `list_sites`
- `add_site`
- `select_site`
- `get_active_site`
- `remove_site`

### Test Documentation

For more detailed information about the testing approach, see the [tests/README.md](tests/README.md) file.

## SSE Transport Implementation Details

The SSE transport implementation follows the MCP protocol specification:

1. **Connection Establishment**:
   - Client connects to `/sse` endpoint via GET request
   - Server creates an SSEServerTransport instance
   - Server sends an "endpoint" event with the session ID

2. **Message Exchange**:
   - Client sends requests to `/message?sessionId={id}` endpoint via POST
   - Server responds with "Accepted" (status 202)
   - Server sends the actual response via the SSE connection

3. **Key Implementation Notes**:
   - The `/message` endpoint must not use body-parser middleware
   - The correct method name for calling tools is `tools/call`
   - The session ID must be included in the request URL

4. **Error Handling**:
   - Transport errors are logged to the console
   - JSON-RPC errors are sent back via the SSE connection

## Configuration

The server uses a JSON configuration file to store settings and site information. By default, it looks for `config.json` in the project root.

```json
{
  "server": {
    "transport": "stdio",
    "http": {
      "port": 3000,
      "authToken": "default-token"
    }
  },
  "sites": [
    {
      "id": "example",
      "name": "Example WordPress Site",
      "url": "https://example.com",
      "username": "admin",
      "applicationPassword": "xxxx xxxx xxxx xxxx xxxx xxxx"
    }
  ]
}
```

## Available Tools

### Test Tools

- `ping`: Simple ping tool to verify the server is working
- `server_info`: Get information about the server

### Site Management Tools

- `add_site`: Add a new WordPress site
- `list_sites`: List all configured sites
- `get_site`: Get a site by ID or name
- `update_site`: Update a site
- `remove_site`: Remove a site
- `select_site`: Select a site as the active site
- `get_active_site`: Get the active site
- `test_site_connectivity`: Test connectivity to a site
- `get_site_info`: Get information about a site

### WordPress Content Tools (Coming Soon)

- `get_posts`: Get posts from the selected site
- `create_post`: Create a new post
- `update_post`: Update an existing post
- `delete_post`: Delete a post
- Similar tools for pages, media, users, etc.

## Development

### Project Structure

```
wordpress-mcp/
├── package.json          # Project metadata and dependencies
├── index.js              # Main entry point with CLI parsing
├── server.js             # Core server implementation
├── config.js             # Configuration management
├── transport/            # Transport layer implementations
│   ├── index.js          # Transport factory
│   └── http.js           # HTTP transport
├── sites/                # Site management
│   ├── index.js          # Site management main module
│   ├── storage.js        # Site configuration storage
│   └── auth.js           # Authentication utilities
├── wordpress/            # WordPress API client
│   ├── index.js          # Main WordPress client
│   ├── client.js         # Base REST client
│   ├── auth.js           # Authentication methods
│   └── endpoints/        # WordPress API endpoints
└── tools/                # MCP tool implementations
    ├── test-tools.js     # Simple test tools
    ├── site-tools.js     # Site management tools
    └── ...               # Other WordPress tools
```

## License

ISC
