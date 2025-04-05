/**
 * Taxonomy Tools for WordPress MCP Server
 * 
 * This module provides tools for managing taxonomies (categories, tags, etc.) in WordPress.
 */
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register taxonomy tools with the MCP server
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Configuration options
 * @param {Object} options.siteManager - The site manager instance
 */
export function registerTaxonomyTools(server, options) {
  console.error('[Tools] Registering taxonomy management tools');
  
  const { siteManager } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_taxonomies',
      description: 'List all taxonomies registered in WordPress',
      inputSchema: {
        type: 'object',
        properties: {
          siteId: {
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
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          page: {
            type: 'number',
            description: 'Page number (optional, default: 1)'
          },
          perPage: {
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
          siteId: {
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
          siteId: {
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
          siteId: {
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
          siteId: {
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
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          page: {
            type: 'number',
            description: 'Page number (optional, default: 1)'
          },
          perPage: {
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
          siteId: {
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
          siteId: {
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
          siteId: {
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
          siteId: {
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
  
  // Add tools to the list of tools
  server.setRequestHandler(ListToolsRequestSchema, async (request, response) => {
    const currentTools = response.tools || [];
    return {
      tools: [...currentTools, ...tools]
    };
  });
  
  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request, response) => {
    const { name, arguments: args } = request.params;
    
    // Get the site client
    const siteId = args.siteId;
    const site = siteId ? await siteManager.getSite(siteId) : await siteManager.getActiveSite();
    
    if (!site) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              status: 'error',
              message: siteId 
                ? `Site with ID ${siteId} not found` 
                : 'No active site. Please select a site first with select_site.'
            }, null, 2)
          }
        ],
        isError: true
      };
    }
    
    const client = site.client;
    
    // Handle taxonomy tools
    switch (name) {
      case 'list_taxonomies': {
        console.error(`[Tool:${name}] Listing taxonomies for site ${site.name}`);
        
        try {
          const response = await client.get('/wp/v2/taxonomies');
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'list_categories': {
        console.error(`[Tool:${name}] Listing categories for site ${site.name}`);
        
        try {
          const params = {
            page: args.page || 1,
            per_page: args.perPage || 10
          };
          
          if (args.search) params.search = args.search;
          if (args.parent !== undefined) params.parent = args.parent;
          
          const response = await client.get('/wp/v2/categories', { params });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  categories: response.data,
                  total: parseInt(response.headers['x-wp-total'] || '0'),
                  totalPages: parseInt(response.headers['x-wp-totalpages'] || '0')
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'get_category': {
        console.error(`[Tool:${name}] Getting category ${args.id} for site ${site.name}`);
        
        try {
          const response = await client.get(`/wp/v2/categories/${args.id}`);
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'create_category': {
        console.error(`[Tool:${name}] Creating category ${args.name} for site ${site.name}`);
        
        try {
          const data = {
            name: args.name
          };
          
          if (args.slug) data.slug = args.slug;
          if (args.description) data.description = args.description;
          if (args.parent !== undefined) data.parent = args.parent;
          
          const response = await client.post('/wp/v2/categories', data);
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'update_category': {
        console.error(`[Tool:${name}] Updating category ${args.id} for site ${site.name}`);
        
        try {
          const data = {};
          
          if (args.name) data.name = args.name;
          if (args.slug) data.slug = args.slug;
          if (args.description) data.description = args.description;
          if (args.parent !== undefined) data.parent = args.parent;
          
          const response = await client.put(`/wp/v2/categories/${args.id}`, data);
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'delete_category': {
        console.error(`[Tool:${name}] Deleting category ${args.id} for site ${site.name}`);
        
        try {
          const params = {};
          if (args.force) params.force = true;
          
          const response = await client.delete(`/wp/v2/categories/${args.id}`, { params });
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'list_tags': {
        console.error(`[Tool:${name}] Listing tags for site ${site.name}`);
        
        try {
          const params = {
            page: args.page || 1,
            per_page: args.perPage || 10
          };
          
          if (args.search) params.search = args.search;
          
          const response = await client.get('/wp/v2/tags', { params });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  tags: response.data,
                  total: parseInt(response.headers['x-wp-total'] || '0'),
                  totalPages: parseInt(response.headers['x-wp-totalpages'] || '0')
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'get_tag': {
        console.error(`[Tool:${name}] Getting tag ${args.id} for site ${site.name}`);
        
        try {
          const response = await client.get(`/wp/v2/tags/${args.id}`);
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'create_tag': {
        console.error(`[Tool:${name}] Creating tag ${args.name} for site ${site.name}`);
        
        try {
          const data = {
            name: args.name
          };
          
          if (args.slug) data.slug = args.slug;
          if (args.description) data.description = args.description;
          
          const response = await client.post('/wp/v2/tags', data);
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'update_tag': {
        console.error(`[Tool:${name}] Updating tag ${args.id} for site ${site.name}`);
        
        try {
          const data = {};
          
          if (args.name) data.name = args.name;
          if (args.slug) data.slug = args.slug;
          if (args.description) data.description = args.description;
          
          const response = await client.put(`/wp/v2/tags/${args.id}`, data);
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      case 'delete_tag': {
        console.error(`[Tool:${name}] Deleting tag ${args.id} for site ${site.name}`);
        
        try {
          const params = {};
          if (args.force) params.force = true;
          
          const response = await client.delete(`/wp/v2/tags/${args.id}`, { params });
          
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
          console.error(`[Tool:${name}] Error:`, error);
          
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
      }
      
      default:
        // If this tool name is not handled here, return null to let other handlers process it
        return null;
    }
  });
}
