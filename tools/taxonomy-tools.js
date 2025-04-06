/**
 * Taxonomy Tools for WordPress MCP Server
 * 
 * This module provides tools for managing taxonomies (categories, tags, etc.) in WordPress.
 */
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register taxonomy tools with the MCP server
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Configuration options
 * @param {Object} options.siteManager - The site manager instance
 * @param {Function} options.registerToolHandler - Function to register a tool handler
 */
export function registerTaxonomyTools(server, options) {
  console.error('[Tools] Registering taxonomy management tools');
  
  const { siteManager, registerToolHandler } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_taxonomies',
      description: 'List all taxonomies registered in WordPress',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          }
        }
      }
    },
    {
      name: 'list_categories',
      description: 'List all categories',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          page: {
            type: 'number',
            description: 'Page number (optional, default: 1)'
          },
          per_page: {
            type: 'number',
            description: 'Number of categories per page (optional, default: 10)'
          },
          search: {
            type: 'string',
            description: 'Search term (optional)'
          },
          parent: {
            type: 'number',
            description: 'Parent category ID (optional)'
          }
        }
      }
    },
    {
      name: 'get_category',
      description: 'Get a category by ID',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          id: {
            type: 'number',
            description: 'Category ID'
          }
        },
        required: ['id']
      }
    },
    {
      name: 'create_category',
      description: 'Create a new category',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          name: {
            type: 'string',
            description: 'Category name'
          },
          slug: {
            type: 'string',
            description: 'Category slug (optional)'
          },
          description: {
            type: 'string',
            description: 'Category description (optional)'
          },
          parent: {
            type: 'number',
            description: 'Parent category ID (optional)'
          }
        },
        required: ['name']
      }
    },
    {
      name: 'update_category',
      description: 'Update a category',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          id: {
            type: 'number',
            description: 'Category ID'
          },
          name: {
            type: 'string',
            description: 'Category name (optional)'
          },
          slug: {
            type: 'string',
            description: 'Category slug (optional)'
          },
          description: {
            type: 'string',
            description: 'Category description (optional)'
          },
          parent: {
            type: 'number',
            description: 'Parent category ID (optional)'
          }
        },
        required: ['id']
      }
    },
    {
      name: 'delete_category',
      description: 'Delete a category',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          id: {
            type: 'number',
            description: 'Category ID'
          },
          force: {
            type: 'boolean',
            description: 'Whether to bypass trash and force deletion (optional, default: false)'
          }
        },
        required: ['id']
      }
    },
    {
      name: 'list_tags',
      description: 'List all tags',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          page: {
            type: 'number',
            description: 'Page number (optional, default: 1)'
          },
          per_page: {
            type: 'number',
            description: 'Number of tags per page (optional, default: 10)'
          },
          search: {
            type: 'string',
            description: 'Search term (optional)'
          }
        }
      }
    },
    {
      name: 'get_tag',
      description: 'Get a tag by ID',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          id: {
            type: 'number',
            description: 'Tag ID'
          }
        },
        required: ['id']
      }
    },
    {
      name: 'create_tag',
      description: 'Create a new tag',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          name: {
            type: 'string',
            description: 'Tag name'
          },
          slug: {
            type: 'string',
            description: 'Tag slug (optional)'
          },
          description: {
            type: 'string',
            description: 'Tag description (optional)'
          }
        },
        required: ['name']
      }
    },
    {
      name: 'update_tag',
      description: 'Update a tag',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          id: {
            type: 'number',
            description: 'Tag ID'
          },
          name: {
            type: 'string',
            description: 'Tag name (optional)'
          },
          slug: {
            type: 'string',
            description: 'Tag slug (optional)'
          },
          description: {
            type: 'string',
            description: 'Tag description (optional)'
          }
        },
        required: ['id']
      }
    },
    {
      name: 'delete_tag',
      description: 'Delete a tag',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          id: {
            type: 'number',
            description: 'Tag ID'
          },
          force: {
            type: 'boolean',
            description: 'Whether to bypass trash and force deletion (optional, default: false)'
          }
        },
        required: ['id']
      }
    }
  ];
  
  // Register tool definitions with the server
  console.error('[TaxonomyTools:DEBUG] Checking for centralized registration method');
  console.error('[TaxonomyTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[TaxonomyTools:DEBUG] Using centralized registration method');
    console.error('[TaxonomyTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] Taxonomy tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[TaxonomyTools:DEBUG] Falling back to legacy registration method');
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
    // Register list_taxonomies tool handler
    registerToolHandler('list_taxonomies', async (args) => {
      console.error('[Tool:list_taxonomies] Listing taxonomies');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const response = await client.client.get('/wp/v2/taxonomies');
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                taxonomies: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:list_taxonomies] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register list_categories tool handler
    registerToolHandler('list_categories', async (args) => {
      console.error('[Tool:list_categories] Listing categories');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const params = {
          page: args.page || 1,
          per_page: args.per_page || 10
        };
        
        if (args.search) params.search = args.search;
        if (args.parent !== undefined) params.parent = args.parent;
        
        const response = await client.client.get('/wp/v2/categories', params);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                categories: response.data,
                total: parseInt(client.client.lastResponse?.headers?.get('X-WP-Total') || '0', 10),
                totalPages: parseInt(client.client.lastResponse?.headers?.get('X-WP-TotalPages') || '0', 10)
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:list_categories] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register get_category tool handler
    registerToolHandler('get_category', async (args) => {
      console.error('[Tool:get_category] Getting category:', args.id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const response = await client.client.get(`/wp/v2/categories/${args.id}`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                category: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:get_category] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register create_category tool handler
    registerToolHandler('create_category', async (args) => {
      console.error('[Tool:create_category] Creating category:', args.name);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const data = {
          name: args.name
        };
        
        if (args.slug) data.slug = args.slug;
        if (args.description) data.description = args.description;
        if (args.parent !== undefined) data.parent = args.parent;
        
        const response = await client.client.post('/wp/v2/categories', data);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                category: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:create_category] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register update_category tool handler
    registerToolHandler('update_category', async (args) => {
      console.error('[Tool:update_category] Updating category:', args.id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const data = {};
        
        if (args.name) data.name = args.name;
        if (args.slug) data.slug = args.slug;
        if (args.description) data.description = args.description;
        if (args.parent !== undefined) data.parent = args.parent;
        
        const response = await client.client.put(`/wp/v2/categories/${args.id}`, data);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                category: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:update_category] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register delete_category tool handler
    registerToolHandler('delete_category', async (args) => {
      console.error('[Tool:delete_category] Deleting category:', args.id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const params = {};
        if (args.force) params.force = true;
        
        const response = await client.client.delete(`/wp/v2/categories/${args.id}`, { params });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                category: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:delete_category] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register list_tags tool handler
    registerToolHandler('list_tags', async (args) => {
      console.error('[Tool:list_tags] Listing tags');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const params = {
          page: args.page || 1,
          per_page: args.per_page || 10
        };
        
        if (args.search) params.search = args.search;
        
        const response = await client.client.get('/wp/v2/tags', params);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                tags: response.data,
                total: parseInt(client.client.lastResponse?.headers?.get('X-WP-Total') || '0', 10),
                totalPages: parseInt(client.client.lastResponse?.headers?.get('X-WP-TotalPages') || '0', 10)
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:list_tags] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register get_tag tool handler
    registerToolHandler('get_tag', async (args) => {
      console.error('[Tool:get_tag] Getting tag:', args.id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const response = await client.client.get(`/wp/v2/tags/${args.id}`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                tag: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:get_tag] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register create_tag tool handler
    registerToolHandler('create_tag', async (args) => {
      console.error('[Tool:create_tag] Creating tag:', args.name);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const data = {
          name: args.name
        };
        
        if (args.slug) data.slug = args.slug;
        if (args.description) data.description = args.description;
        
        const response = await client.client.post('/wp/v2/tags', data);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                tag: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:create_tag] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register update_tag tool handler
    registerToolHandler('update_tag', async (args) => {
      console.error('[Tool:update_tag] Updating tag:', args.id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const data = {};
        
        if (args.name) data.name = args.name;
        if (args.slug) data.slug = args.slug;
        if (args.description) data.description = args.description;
        
        const response = await client.client.put(`/wp/v2/tags/${args.id}`, data);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                tag: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:update_tag] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
    
    // Register delete_tag tool handler
    registerToolHandler('delete_tag', async (args) => {
      console.error('[Tool:delete_tag] Deleting tag:', args.id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const params = {};
        if (args.force) params.force = true;
        
        const response = await client.client.delete(`/wp/v2/tags/${args.id}`, { params });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                tag: response.data
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:delete_tag] Error:', error);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'error',
                message: error.message,
                code: error.code
              }, null, 2)
            }
          ],
          isError: true
        };
      }
    });
  }
}
