/**
 * Plugin Management Tools for WordPress MCP Server
 * 
 * This module provides MCP tools for managing WordPress plugins.
 * It includes tools for listing, installing, activating, deactivating,
 * updating, and deleting plugins.
 */
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register plugin management tools with the MCP server
 * 
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Tool options
 * @param {SiteManager} options.siteManager - The site manager instance
 * @param {Function} options.registerToolHandler - Function to register a tool handler
 */
export function registerPluginTools(server, options) {
  console.error('[Tools] Registering plugin management tools');
  
  const { siteManager, registerToolHandler } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_plugins',
      description: 'List all installed plugins on a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          status: {
            type: 'string',
            description: 'Filter plugins by status (all, active, inactive)',
            enum: ['all', 'active', 'inactive'],
            default: 'all'
          }
        }
      }
    },
    {
      name: 'get_plugin',
      description: 'Get details for a specific plugin',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          plugin_slug: {
            type: 'string',
            description: 'Plugin slug (e.g., akismet/akismet)'
          }
        },
        required: ['plugin_slug']
      }
    },
    {
      name: 'install_plugin',
      description: 'Install a plugin from the WordPress repository or a custom URL',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          plugin_slug: {
            type: 'string',
            description: 'Plugin slug from the WordPress repository'
          },
          plugin_url: {
            type: 'string',
            description: 'URL to a plugin ZIP file'
          },
          activate: {
            type: 'boolean',
            description: 'Whether to activate the plugin after installation',
            default: false
          }
        },
        oneOf: [
          { required: ['plugin_slug'] },
          { required: ['plugin_url'] }
        ]
      }
    },
    {
      name: 'activate_plugin',
      description: 'Activate an installed plugin',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          plugin_slug: {
            type: 'string',
            description: 'Plugin slug (e.g., akismet/akismet)'
          }
        },
        required: ['plugin_slug']
      }
    },
    {
      name: 'deactivate_plugin',
      description: 'Deactivate an installed plugin',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          plugin_slug: {
            type: 'string',
            description: 'Plugin slug (e.g., akismet/akismet)'
          }
        },
        required: ['plugin_slug']
      }
    },
    {
      name: 'update_plugin',
      description: 'Update a plugin to the latest version',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          plugin_slug: {
            type: 'string',
            description: 'Plugin slug (e.g., akismet/akismet)'
          }
        },
        required: ['plugin_slug']
      }
    },
    {
      name: 'delete_plugin',
      description: 'Delete an installed plugin',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          plugin_slug: {
            type: 'string',
            description: 'Plugin slug (e.g., akismet/akismet)'
          }
        },
        required: ['plugin_slug']
      }
    },
    {
      name: 'search_plugins',
      description: 'Search for plugins in the WordPress repository',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          search_term: {
            type: 'string',
            description: 'Search term'
          },
          page: {
            type: 'integer',
            description: 'Page number',
            default: 1
          },
          per_page: {
            type: 'integer',
            description: 'Number of results per page',
            default: 10
          }
        },
        required: ['search_term']
      }
    }
  ];
  
  // Register tool definitions with the server
  console.error('[PluginTools:DEBUG] Checking for centralized registration method');
  console.error('[PluginTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[PluginTools:DEBUG] Using centralized registration method');
    console.error('[PluginTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] Plugin tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[PluginTools:DEBUG] Falling back to legacy registration method');
    server.setRequestHandler(ListToolsRequestSchema, async (request) => {
      try {
        // Get existing tools
        let response;
        if (typeof request.next === 'function') {
          response = await request.next();
        } else {
          // If request.next is not available, create a default response
          response = { tools: [] };
        }
        
        // Add our tools
        response.tools = [...(response.tools || []), ...tools];
        
        return response;
      } catch (error) {
        console.error('[ListTools] Error:', error);
        return { tools };
      }
    });
  }
  
  // Register individual tool handlers
  if (registerToolHandler) {
    // Register list_plugins tool handler
    registerToolHandler('list_plugins', async (args) => {
      console.error('[Tool:list_plugins] Listing plugins');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        let plugins;
        
        try {
          // First try the standard WordPress REST API endpoint
          const response = await client.client.get('/wp/v2/plugins');
          plugins = response;
        } catch (error) {
          try {
            // If the standard endpoint fails, try our custom endpoint
            const response = await client.client.get('/wp-json/mcp/v1/plugins');
            plugins = response.data;
          } catch (customError) {
            // If both endpoints fail, return instructions for setting up the plugin
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    status: 'error',
                    message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.',
                    instructions: `
To enable plugin management, you need to add a custom endpoint to your WordPress site.
Create a plugin with the following code:

<?php
/**
 * Plugin Name: MCP Plugin Management
 * Description: Adds REST API endpoints for plugin management
 * Version: 1.0
 * Author: MCP
 */

// Register REST API endpoints
add_action('rest_api_init', function () {
    // List plugins
    register_rest_route('mcp/v1', '/plugins', array(
        'methods' => 'GET',
        'callback' => 'mcp_get_plugins',
        'permission_callback' => function () {
            return current_user_can('install_plugins');
        }
    ));
    
    // Get plugin details
    register_rest_route('mcp/v1', '/plugins/(?P<slug>[\\w-\\.]+)', array(
        'methods' => 'GET',
        'callback' => 'mcp_get_plugin',
        'permission_callback' => function () {
            return current_user_can('install_plugins');
        }
    ));
    
    // Install plugin
    register_rest_route('mcp/v1', '/plugins', array(
        'methods' => 'POST',
        'callback' => 'mcp_install_plugin',
        'permission_callback' => function () {
            return current_user_can('install_plugins');
        }
    ));
    
    // Update plugin
    register_rest_route('mcp/v1', '/plugins/(?P<slug>[\\w-\\.]+)', array(
        'methods' => 'PUT',
        'callback' => 'mcp_update_plugin',
        'permission_callback' => function () {
            return current_user_can('install_plugins');
        }
    ));
    
    // Activate plugin
    register_rest_route('mcp/v1', '/plugins/(?P<slug>[\\w-\\.]+)/activate', array(
        'methods' => 'POST',
        'callback' => 'mcp_activate_plugin',
        'permission_callback' => function () {
            return current_user_can('activate_plugins');
        }
    ));
    
    // Deactivate plugin
    register_rest_route('mcp/v1', '/plugins/(?P<slug>[\\w-\\.]+)/deactivate', array(
        'methods' => 'POST',
        'callback' => 'mcp_deactivate_plugin',
        'permission_callback' => function () {
            return current_user_can('activate_plugins');
        }
    ));
    
    // Delete plugin
    register_rest_route('mcp/v1', '/plugins/(?P<slug>[\\w-\\.]+)', array(
        'methods' => 'DELETE',
        'callback' => 'mcp_delete_plugin',
        'permission_callback' => function () {
            return current_user_can('delete_plugins');
        }
    ));
    
    // Search plugins
    register_rest_route('mcp/v1', '/plugins/search', array(
        'methods' => 'GET',
        'callback' => 'mcp_search_plugins',
        'permission_callback' => function () {
            return current_user_can('install_plugins');
        }
    ));
});
`
                  }, null, 2)
                }
              ]
            };
          }
        }
        
        // Filter plugins by status if requested
        if (args.status && args.status !== 'all') {
          const isActive = args.status === 'active';
          plugins = plugins.filter(plugin => plugin.status === (isActive ? 'active' : 'inactive'));
        }
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                count: plugins.length,
                plugins: plugins
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:list_plugins] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register get_plugin tool handler
    registerToolHandler('get_plugin', async (args) => {
      console.error('[Tool:get_plugin] Getting plugin details:', args.plugin_slug);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        try {
          // First try the standard WordPress REST API endpoint
          const response = await client.client.get(`/wp/v2/plugins/${args.plugin_slug}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  plugin: response.data
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the standard endpoint fails, try our custom endpoint
          try {
            const response = await client.client.get(`/wp-json/mcp/v1/plugins/${args.plugin_slug}`);
            
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    status: 'success',
                    plugin: response.data
                  }, null, 2)
                }
              ]
            };
          } catch (customError) {
            // If both endpoints fail, return an error
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    status: 'error',
                    message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.'
                  }, null, 2)
                }
              ],
              isError: true
            };
          }
        }
      } catch (error) {
        console.error('[Tool:get_plugin] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register install_plugin tool handler
    registerToolHandler('install_plugin', async (args) => {
      console.error('[Tool:install_plugin] Installing plugin:', args.plugin_slug || args.plugin_url);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        // We need to use our custom endpoint for this
        const data = {
          plugin_slug: args.plugin_slug,
          plugin_url: args.plugin_url,
          activate: args.activate || false
        };
        
        // Filter out undefined values
        Object.keys(data).forEach(key => {
          if (data[key] === undefined) {
            delete data[key];
          }
        });
        
        try {
          const response = await client.client.post('/wp-json/mcp/v1/plugins', data);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Plugin installed successfully',
                  plugin: response.data.plugin
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint fails, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:install_plugin] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register activate_plugin tool handler
    registerToolHandler('activate_plugin', async (args) => {
      console.error('[Tool:activate_plugin] Activating plugin:', args.plugin_slug);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.post(`/wp-json/mcp/v1/plugins/${args.plugin_slug}/activate`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Plugin activated successfully',
                  plugin: response.data.plugin
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint fails, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:activate_plugin] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register deactivate_plugin tool handler
    registerToolHandler('deactivate_plugin', async (args) => {
      console.error('[Tool:deactivate_plugin] Deactivating plugin:', args.plugin_slug);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.post(`/wp-json/mcp/v1/plugins/${args.plugin_slug}/deactivate`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Plugin deactivated successfully',
                  plugin: response.data.plugin
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint fails, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:deactivate_plugin] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register update_plugin tool handler
    registerToolHandler('update_plugin', async (args) => {
      console.error('[Tool:update_plugin] Updating plugin:', args.plugin_slug);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.put(`/wp-json/mcp/v1/plugins/${args.plugin_slug}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Plugin updated successfully',
                  plugin: response.data.plugin
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint fails, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:update_plugin] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register delete_plugin tool handler
    registerToolHandler('delete_plugin', async (args) => {
      console.error('[Tool:delete_plugin] Deleting plugin:', args.plugin_slug);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.delete(`/wp-json/mcp/v1/plugins/${args.plugin_slug}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Plugin deleted successfully',
                  plugin: response.data.plugin
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint fails, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:delete_plugin] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register search_plugins tool handler
    registerToolHandler('search_plugins', async (args) => {
      console.error('[Tool:search_plugins] Searching plugins:', args.search_term);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        try {
          // We need to use our custom endpoint for this
          const params = {
            search_term: args.search_term,
            page: args.page || 1,
            per_page: args.per_page || 10
          };
          
          const response = await client.client.get('/wp-json/mcp/v1/plugins/search', { params });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  count: response.data.count,
                  pages: response.data.pages,
                  page: response.data.page,
                  plugins: response.data.plugins
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint fails, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The plugin management endpoints are not available. Please install the MCP Plugin Management plugin to enable plugin management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:search_plugins] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
  }
}
