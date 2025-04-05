# WordPress MCP Server

A Model Context Protocol (MCP) server for interacting with WordPress sites via the REST API.

## Features

The WordPress MCP Server provides tools for managing WordPress sites and content:

### Site Management

- Add, list, update, and remove WordPress sites
- Test site connectivity
- Get site information
- Select and manage active site

### Content Management

#### Posts

- List posts with filtering and pagination
- Get post details
- Create new posts
- Update existing posts
- Delete posts

#### Pages

- List pages with filtering and pagination
- Get page details
- Create new pages
- Update existing pages
- Delete pages

#### Media

- List media items with filtering and pagination
- Get media details
- Upload media files
- Update media metadata
- Delete media items

#### Users

- List users with filtering and pagination
- Get user details
- Get current user information
- Create new users
- Update existing users
- Delete users

## Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/wordpress-mcp.git
cd wordpress-mcp
```

2. Install dependencies:

```bash
npm install
```

## Usage

### Starting the Server

#### Using stdio (default)

```bash
npm start
```

#### Using Server-Sent Events (SSE)

```bash
npm run start:sse
```

### Configuration

The server uses a configuration file to store site information. By default, it looks for a `config.json` file in the project root. You can specify a different configuration file using the `--config` option:

```bash
npm start -- --config=/path/to/config.json
```

### Adding a WordPress Site

Before you can interact with a WordPress site, you need to add it to the server:

1. Create an application password in your WordPress admin:
   - Go to Users > Profile
   - Scroll down to "Application Passwords"
   - Enter a name for the application (e.g., "MCP Server")
   - Click "Add New Application Password"
   - Copy the generated password

2. Use the `add_site` tool to add the site:

```json
{
  "name": "My WordPress Site",
  "url": "https://example.com",
  "username": "admin",
  "applicationPassword": "XXXX XXXX XXXX XXXX XXXX XXXX"
}
```

### Using Tools

Once you have added a site, you can use the various tools to interact with it. Here are some examples:

#### List Posts

```json
{
  "per_page": 10,
  "page": 1,
  "status": "publish"
}
```

#### Create a Post

```json
{
  "title": "Hello World",
  "content": "This is my first post!",
  "status": "publish"
}
```

#### Upload Media

```json
{
  "file_path": "/path/to/image.jpg",
  "title": "My Image",
  "alt_text": "A beautiful image"
}
```

## Development

### Project Structure

- `server.js`: Main server implementation
- `tools/`: Tool implementations
  - `test-tools.js`: Basic test tools
  - `site-tools.js`: Site management tools
  - `post-tools.js`: Post management tools
  - `page-tools.js`: Page management tools
  - `media-tools.js`: Media management tools
  - `user-tools.js`: User management tools
- `wordpress/`: WordPress API client
  - `auth.js`: Authentication utilities
  - `client.js`: REST API client
  - `index.js`: Main WordPress client
- `sites/`: Site management
  - `index.js`: Site manager
  - `storage.js`: Site storage

### Adding New Tools

To add new tools, create a new file in the `tools/` directory and register it in `server.js`.

## License

ISC
