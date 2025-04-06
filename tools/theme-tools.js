/**
 * Theme Management Tools for WordPress MCP Server
 * 
 * This module provides MCP tools for managing WordPress themes.
 * It includes tools for listing, installing, activating, updating,
 * and deleting themes.
 */
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register theme management tools with the MCP server
 * 
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Tool options
 * @param {SiteManager} options.siteManager - The site manager instance
 */
export function registerThemeTools(server, options) {
  console.error('[Tools] Registering theme management tools');
  
  const { siteManager } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_themes',
      description: 'List all installed themes on a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          status: {
            type: 'string',
            description: 'Filter themes by status (all, active, inactive)',
            enum: ['all', 'active', 'inactive'],
            default: 'all'
          }
        }
      }
    },
    {
      name: 'get_theme',
      description: 'Get details for a specific theme',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          theme_slug: {
            type: 'string',
            description: 'Theme slug (e.g., twentytwentythree)'
          }
        },
        required: ['theme_slug']
      }
    },
    {
      name: 'install_theme',
      description: 'Install a theme from the WordPress repository or a custom URL',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          theme_slug: {
            type: 'string',
            description: 'Theme slug from the WordPress repository'
          },
          theme_url: {
            type: 'string',
            description: 'URL to a theme ZIP file'
          }
        },
        oneOf: [
          { required: ['theme_slug'] },
          { required: ['theme_url'] }
        ]
      }
    },
    {
      name: 'activate_theme',
      description: 'Activate an installed theme',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          theme_slug: {
            type: 'string',
            description: 'Theme slug (e.g., twentytwentythree)'
          }
        },
        required: ['theme_slug']
      }
    },
    {
      name: 'update_theme',
      description: 'Update a theme to the latest version',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          theme_slug: {
            type: 'string',
            description: 'Theme slug (e.g., twentytwentythree)'
          }
        },
        required: ['theme_slug']
      }
    },
    {
      name: 'delete_theme',
      description: 'Delete an installed theme',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          theme_slug: {
            type: 'string',
            description: 'Theme slug (e.g., twentytwentythree)'
          }
        },
        required: ['theme_slug']
      }
    },
    {
      name: 'search_themes',
      description: 'Search for themes in the WordPress repository',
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
  console.error('[ThemeTools:DEBUG] Checking for centralized registration method');
  console.error('[ThemeTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  console.error('[ThemeTools:DEBUG] server object keys:', Object.keys(server));
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[ThemeTools:DEBUG] Using centralized registration method');
    console.error('[ThemeTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] Theme tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[ThemeTools:DEBUG] Falling back to legacy registration method');
    server.setRequestHandler(ListToolsRequestSchema, async (request) => {
      console.error('[ThemeTools:DEBUG] Legacy ListToolsRequestSchema handler called');
      try {
        // Get existing tools
        let response;
        if (typeof request.next === 'function') {
          console.error('[ThemeTools:DEBUG] Calling request.next()');
          response = await request.next();
          console.error('[ThemeTools:DEBUG] request.next() returned:', JSON.stringify(response));
        } else {
          // If request.next is not available, create a default response
          console.error('[ThemeTools:DEBUG] request.next not available, creating default response');
          response = { tools: [] };
        }
        
        // Add our tools
        console.error('[ThemeTools:DEBUG] Adding theme tools to response');
        response.tools = [...(response.tools || []), ...tools];
        
        console.error('[ListTools] Theme tools registered using legacy method:', tools.map(t => t.name));
        
        return response;
      } catch (error) {
        console.error('[ListTools] Error:', error);
        console.error('[ThemeTools:DEBUG] Error in legacy handler:', error);
        return { tools };
      }
    });
  }
  
  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    
    // Check if this is one of our tools
    const tool = tools.find(t => t.name === name);
    if (!tool) {
      // If this is not one of our tools, pass to the next handler if available
      if (typeof request.next === 'function') {
        return request.next();
      } else {
        // If request.next is not available, return an error
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: `Unknown tool: ${name}`
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    }
    
    console.error(`[Tool:${name}] Executing with args:`, args);
    
    try {
      // Get the site client
      const client = args.site_id
        ? siteManager.createClientForSite(args.site_id)
        : siteManager.createClientForActiveSite();
      
      // Execute the tool
      if (name === 'list_themes') {
        try {
          // First try the standard WordPress REST API endpoint
          const response = await client.client.get('/wp/v2/themes');
          
          // Filter themes by status if requested
          let themes = response.data;
          if (args.status && args.status !== 'all') {
            const isActive = args.status === 'active';
            themes = Object.values(themes).filter(theme => theme.status === (isActive ? 'active' : 'inactive'));
          } else {
            themes = Object.values(themes);
          }
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  count: themes.length,
                  themes: themes
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the standard endpoint fails, try our custom endpoint
          try {
            const response = await client.client.get('/wp-json/mcp/v1/themes');
            
            // Filter themes by status if requested
            let themes = response.data;
            if (args.status && args.status !== 'all') {
              const isActive = args.status === 'active';
              themes = themes.filter(theme => theme.status === (isActive ? 'active' : 'inactive'));
            }
            
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    status: 'success',
                    count: themes.length,
                    themes: themes
                  }, null, 2)
                }
              ]
            };
          } catch (customError) {
            // If both endpoints fail, return instructions for setting up the plugin
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    status: 'error',
                    message: 'The theme management endpoints are not available. Please install the MCP Theme Management plugin to enable theme management.',
                    instructions: 'Please create a WordPress plugin that adds REST API endpoints for theme management.'
                  }, null, 2)
                }
              ]
            };
          }
        }
      }
      
      if (name === 'get_theme') {
        const { theme_slug } = args;
        
        try {
          // First try the standard WordPress REST API endpoint
          const response = await client.client.get(`/wp/v2/themes/${theme_slug}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  theme: response.data
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the standard endpoint fails, try our custom endpoint
          try {
            const response = await client.client.get(`/wp-json/mcp/v1/themes/${theme_slug}`);
            
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    status: 'success',
                    theme: response.data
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
                    message: 'The theme management endpoints are not available. Please install the MCP Theme Management plugin to enable theme management.'
                  }, null, 2)
                }
              ],
              isError: true
            };
          }
        }
      }
      
      if (name === 'install_theme') {
        const { theme_slug, theme_url } = args;
        
        try {
          // We need to use our custom endpoint for this
          const data = {
            theme_slug,
            theme_url
          };
          
          // Filter out undefined values
          Object.keys(data).forEach(key => {
            if (data[key] === undefined) {
              delete data[key];
            }
          });
          
          const response = await client.client.post('/wp-json/mcp/v1/themes', data);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Theme installed successfully',
                  theme: response.data.theme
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
                  message: 'The theme management endpoints are not available. Please install the MCP Theme Management plugin to enable theme management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      }
      
      if (name === 'activate_theme') {
        const { theme_slug } = args;
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.post(`/wp-json/mcp/v1/themes/${theme_slug}/activate`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Theme activated successfully',
                  theme: response.data.theme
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
                  message: 'The theme management endpoints are not available. Please install the MCP Theme Management plugin to enable theme management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      }
      
      if (name === 'update_theme') {
        const { theme_slug } = args;
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.put(`/wp-json/mcp/v1/themes/${theme_slug}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Theme updated successfully',
                  theme: response.data.theme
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
                  message: 'The theme management endpoints are not available. Please install the MCP Theme Management plugin to enable theme management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      }
      
      if (name === 'delete_theme') {
        const { theme_slug } = args;
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.delete(`/wp-json/mcp/v1/themes/${theme_slug}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: 'Theme deleted successfully',
                  theme: response.data.theme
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
                  message: 'The theme management endpoints are not available. Please install the MCP Theme Management plugin to enable theme management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      }
      
      if (name === 'search_themes') {
        const { search_term, page, per_page } = args;
        
        try {
          // We need to use our custom endpoint for this
          const params = {
            search_term,
            page: page || 1,
            per_page: per_page || 10
          };
          
          const response = await client.client.get('/wp-json/mcp/v1/themes/search', { params });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  count: response.data.count,
                  pages: response.data.pages,
                  page: response.data.page,
                  themes: response.data.themes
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
                  message: 'The theme management endpoints are not available. Please install the MCP Theme Management plugin to enable theme management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      }
      
      // If we get here, the tool wasn't handled
      throw new Error(`Tool not implemented: ${name}`);
    } catch (error) {
      console.error(`[Tool:${name}] Error:`, error);
      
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
