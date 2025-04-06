/**
 * WordPress MCP Server
 * 
 * This module implements the core MCP server for WordPress integration.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { registerTestTools } from './tools/test-tools.js';
import { registerSiteTools } from './tools/site-tools.js';
import { registerPostTools } from './tools/post-tools.js';
import { registerPageTools } from './tools/page-tools.js';
import { registerMediaTools } from './tools/media-tools.js';
import { registerUserTools } from './tools/user-tools.js';
import { registerRoleTools } from './tools/role-tools.js';
import { registerTaxonomyTools } from './tools/taxonomy-tools.js';
import { registerCustomPostTypesTools } from './tools/custom-post-types-tools.js';
import { registerPluginTools } from './tools/plugin-tools.js';
import { registerThemeTools } from './tools/theme-tools.js';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

// Get directory name in ESM
const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * WordPress MCP Server
 * Implements a Model Context Protocol server for WordPress integration
 */
export class WordPressMcpServer {
  /**
   * Create a new WordPress MCP Server
   * @param {Object} options - Configuration options
   * @param {string} options.configPath - Path to the configuration file
   */
  constructor(options = {}) {
    this.configPath = options.configPath || path.join(__dirname, 'config.json');
    this.config = this.loadConfig();
    
    // Store tool handlers
    this.toolHandlers = new Map();
    
    // Initialize the MCP server
    this.server = new Server(
      {
        name: 'wordpress-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );
    
    // Set up error handling
    this.server.onerror = (error) => {
      console.error('[MCP Error]', error);
    };
    
    // Register tools
    this.registerTools();
    
    // Register the centralized tool handler
    this.registerCentralizedToolHandler();
    
    console.error('[Server] WordPress MCP Server initialized');
  }
  
  /**
   * Load the server configuration
   * @returns {Object} The server configuration
   */
  loadConfig() {
    try {
      if (fs.existsSync(this.configPath)) {
        const configData = fs.readFileSync(this.configPath, 'utf8');
        return JSON.parse(configData);
      }
    } catch (error) {
      console.error('[Config] Error loading configuration:', error);
    }
    
    // Return default configuration
    return {
      server: {
        transport: 'stdio',
        http: {
          port: 3000,
          authToken: 'default-token'
        }
      },
      sites: []
    };
  }
  
  /**
   * Save the server configuration
   */
  saveConfig() {
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf8');
    } catch (error) {
      console.error('[Config] Error saving configuration:', error);
    }
  }
  
  /**
   * Register a tool handler
   * @param {string} toolName - The name of the tool
   * @param {Function} handler - The handler function
   */
  registerToolHandler(toolName, handler) {
    this.toolHandlers.set(toolName, handler);
  }
  
  /**
   * Register the centralized tool handler
   * This handler will delegate to the appropriate tool handler based on the tool name
   */
  registerCentralizedToolHandler() {
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      
      // Check if we have a handler for this tool
      if (this.toolHandlers.has(name)) {
        return this.toolHandlers.get(name)(args);
      }
      
      // If no handler is found, throw an error
      throw new Error(`Unknown tool: ${name}`);
    });
  }
  
  /**
   * Register all tools with the server
   */
  registerTools() {
    console.error('[Server] Registering tools');
    
    // Register test tools
    const testToolHandlers = {};
    registerTestTools(this.server, {
      registerToolHandler: (name, handler) => {
        testToolHandlers[name] = handler;
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register site management tools
    const siteManager = registerSiteTools(this.server, {
      configPath: this.configPath,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register post management tools
    registerPostTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register page management tools
    registerPageTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register media management tools
    registerMediaTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register user management tools
    registerUserTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register role management tools
    registerRoleTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register taxonomy management tools
    registerTaxonomyTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register custom post types management tools
    registerCustomPostTypesTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register plugin management tools
    registerPluginTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // Register theme management tools
    registerThemeTools(this.server, {
      siteManager,
      registerToolHandler: (name, handler) => {
        this.registerToolHandler(name, handler);
      }
    });
    
    // In future phases, we'll register additional tools here:
    // - More WordPress API tools (comments, etc.)
    
    console.error('[Server] Tools registered');
  }
  
  /**
   * Run the server with the specified transport
   * @param {Transport} transport - The transport to use
   */
  async run(transport) {
    console.error('[Server] Starting WordPress MCP Server');
    
    try {
      await this.connect(transport);
      console.error('[Server] WordPress MCP Server running');
      
      // Handle process termination
      process.on('SIGINT', async () => {
        console.error('[Server] Shutting down...');
        await this.server.close();
        process.exit(0);
      });
    } catch (error) {
      console.error('[Server] Error starting server:', error);
      throw error;
    }
  }
  
  /**
   * Connect the server to the specified transport
   * 
   * This method connects the server to the specified transport, allowing it to
   * receive and respond to messages. The transport is responsible for handling
   * the actual communication with the client.
   * 
   * For SSE transport, this method:
   * 1. Initializes the transport
   * 2. Sets up event handlers for messages, errors, and connection close
   * 3. Starts the transport, which sends the initial endpoint event with session ID
   * 
   * @param {Transport} transport - The transport to use (e.g., StdioServerTransport, SSEServerTransport)
   * @returns {Promise<void>} A promise that resolves when the connection is established
   * @throws {Error} If the connection fails
   */
  async connect(transport) {
    return this.server.connect(transport);
  }
}
