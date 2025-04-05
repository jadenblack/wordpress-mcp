/**
 * Custom Post Types Tools for WordPress MCP Server
 * 
 * This module provides tools for managing custom post types in WordPress.
 */
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register custom post types tools with the MCP server
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Configuration options
 * @param {Object} options.siteManager - The site manager instance
 */
export function registerCustomPostTypesTools(server, options) {
  console.error('[Tools] Registering custom post types management tools');
  
  const { siteManager } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_post_types',
      description: 'List all post types registered in WordPress',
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
      name: 'get_post_type',
      description: 'Get a post type by slug',
      inputSchema: {
        type: 'object',
        properties: {
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          slug: {
            type: 'string',
            description: 'Post type slug'
          }
        },
        required: ['slug']
      }
    },
    {
      name: 'list_custom_posts',
      description: 'List posts of a custom post type',
      inputSchema: {
        type: 'object',
        properties: {
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          postType: {
            type: 'string',
            description: 'Custom post type slug'
          },
          page: {
            type: 'number',
            description: 'Page number (optional, default: 1)'
          },
          perPage: {
            type: 'number',
            description: 'Number of posts per page (optional, default: 10)'
          },
          search: {
            type: 'string',
            description: 'Search term (optional)'
          },
          status: {
            type: 'string',
            description: 'Post status (publish, draft, etc.)',
            enum: ['publish', 'draft', 'pending', 'private', 'future', 'trash', 'any']
          }
        },
        required: ['postType']
      }
    },
    {
      name: 'get_custom_post',
      description: 'Get a custom post by ID',
      inputSchema: {
        type: 'object',
        properties: {
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          postType: {
            type: 'string',
            description: 'Custom post type slug'
          },
          id: {
            type: 'number',
            description: 'Post ID'
          }
        },
        required: ['postType', 'id']
      }
    },
    {
      name: 'create_custom_post',
      description: 'Create a custom post',
      inputSchema: {
        type: 'object',
        properties: {
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          postType: {
            type: 'string',
            description: 'Custom post type slug'
          },
          title: {
            type: 'string',
            description: 'Post title'
          },
          content: {
            type: 'string',
            description: 'Post content'
          },
          excerpt: {
            type: 'string',
            description: 'Post excerpt'
          },
          status: {
            type: 'string',
            description: 'Post status',
            enum: ['publish', 'draft', 'pending', 'private', 'future'],
            default: 'draft'
          },
          meta: {
            type: 'object',
            description: 'Post meta data (optional)'
          }
        },
        required: ['postType', 'title', 'content']
      }
    },
    {
      name: 'update_custom_post',
      description: 'Update a custom post',
      inputSchema: {
        type: 'object',
        properties: {
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          postType: {
            type: 'string',
            description: 'Custom post type slug'
          },
          id: {
            type: 'number',
            description: 'Post ID'
          },
          title: {
            type: 'string',
            description: 'Post title'
          },
          content: {
            type: 'string',
            description: 'Post content'
          },
          excerpt: {
            type: 'string',
            description: 'Post excerpt'
          },
          status: {
            type: 'string',
            description: 'Post status',
            enum: ['publish', 'draft', 'pending', 'private', 'future', 'trash']
          },
          meta: {
            type: 'object',
            description: 'Post meta data (optional)'
          }
        },
        required: ['postType', 'id']
      }
    },
    {
      name: 'delete_custom_post',
      description: 'Delete a custom post',
      inputSchema: {
        type: 'object',
        properties: {
          siteId: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          postType: {
            type: 'string',
            description: 'Custom post type slug'
          },
          id: {
            type: 'number',
            description: 'Post ID'
          },
          force: {
            type: 'boolean',
            description: 'Whether to bypass trash and force deletion',
            default: false
          }
        },
        required: ['postType', 'id']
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
    
    // Handle custom post types tools
    switch (name) {
      case 'list_post_types': {
        console.error(`[Tool:${name}] Listing post types for site ${site.name}`);
        
        try {
          const response = await client.get('/wp/v2/types');
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  postTypes: response.data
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
      
      case 'get_post_type': {
        console.error(`[Tool:${name}] Getting post type ${args.slug} for site ${site.name}`);
        
        try {
          const response = await client.get(`/wp/v2/types/${args.slug}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  postType: response.data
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
      
      case 'list_custom_posts': {
        console.error(`[Tool:${name}] Listing ${args.postType} posts for site ${site.name}`);
        
        try {
          const params = {
            page: args.page || 1,
            per_page: args.perPage || 10
          };
          
          if (args.search) params.search = args.search;
          if (args.status) params.status = args.status;
          
          const response = await client.get(`/wp/v2/${args.postType}`, { params });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  posts: response.data,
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
      
      case 'get_custom_post': {
        console.error(`[Tool:${name}] Getting ${args.postType} post ${args.id} for site ${site.name}`);
        
        try {
          const response = await client.get(`/wp/v2/${args.postType}/${args.id}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  post: response.data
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
      
      case 'create_custom_post': {
        console.error(`[Tool:${name}] Creating ${args.postType} post for site ${site.name}`);
        
        try {
          const data = {
            title: args.title,
            content: args.content,
            status: args.status || 'draft'
          };
          
          if (args.excerpt) data.excerpt = args.excerpt;
          if (args.meta) data.meta = args.meta;
          
          const response = await client.post(`/wp/v2/${args.postType}`, data);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  post: response.data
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
      
      case 'update_custom_post': {
        console.error(`[Tool:${name}] Updating ${args.postType} post ${args.id} for site ${site.name}`);
        
        try {
          const data = {};
          
          if (args.title) data.title = args.title;
          if (args.content) data.content = args.content;
          if (args.excerpt) data.excerpt = args.excerpt;
          if (args.status) data.status = args.status;
          if (args.meta) data.meta = args.meta;
          
          const response = await client.put(`/wp/v2/${args.postType}/${args.id}`, data);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  post: response.data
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
      
      case 'delete_custom_post': {
        console.error(`[Tool:${name}] Deleting ${args.postType} post ${args.id} for site ${site.name}`);
        
        try {
          const params = {};
          if (args.force) params.force = true;
          
          const response = await client.delete(`/wp/v2/${args.postType}/${args.id}`, { params });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  post: response.data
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
