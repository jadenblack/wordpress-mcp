/**
 * Custom Post Types Tools for WordPress MCP Server
 * 
 * This module provides tools for managing custom post types in WordPress.
 */
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register custom post types tools with the MCP server
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Configuration options
 * @param {Object} options.siteManager - The site manager instance
 * @param {Function} options.registerToolHandler - Function to register a tool handler
 */
export function registerCustomPostTypesTools(server, options) {
  console.error('[Tools] Registering custom post types management tools');
  
  const { siteManager, registerToolHandler } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_post_types',
      description: 'List all post types registered in WordPress',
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
      name: 'get_post_type',
      description: 'Get a post type by slug',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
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
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          post_type: {
            type: 'string',
            description: 'Custom post type slug'
          },
          page: {
            type: 'number',
            description: 'Page number (optional, default: 1)'
          },
          per_page: {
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
        required: ['post_type']
      }
    },
    {
      name: 'get_custom_post',
      description: 'Get a custom post by ID',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          post_type: {
            type: 'string',
            description: 'Custom post type slug'
          },
          id: {
            type: 'number',
            description: 'Post ID'
          }
        },
        required: ['post_type', 'id']
      }
    },
    {
      name: 'create_custom_post',
      description: 'Create a custom post',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          post_type: {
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
        required: ['post_type', 'title', 'content']
      }
    },
    {
      name: 'update_custom_post',
      description: 'Update a custom post',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          post_type: {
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
        required: ['post_type', 'id']
      }
    },
    {
      name: 'delete_custom_post',
      description: 'Delete a custom post',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (optional, uses active site if not provided)'
          },
          post_type: {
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
        required: ['post_type', 'id']
      }
    }
  ];
  
  // Register tool definitions with the server
  console.error('[CustomPostTypesTools:DEBUG] Checking for centralized registration method');
  console.error('[CustomPostTypesTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[CustomPostTypesTools:DEBUG] Using centralized registration method');
    console.error('[CustomPostTypesTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] Custom post types tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[CustomPostTypesTools:DEBUG] Falling back to legacy registration method');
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
    // Register list_post_types tool handler
    registerToolHandler('list_post_types', async (args) => {
      console.error('[Tool:list_post_types] Listing post types');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const response = await client.client.get('/wp/v2/types');
        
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
        console.error('[Tool:list_post_types] Error:', error);
        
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
    
    // Register get_post_type tool handler
    registerToolHandler('get_post_type', async (args) => {
      console.error('[Tool:get_post_type] Getting post type:', args.slug);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const response = await client.client.get(`/wp/v2/types/${args.slug}`);
        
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
        console.error('[Tool:get_post_type] Error:', error);
        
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
    
    // Register list_custom_posts tool handler
    registerToolHandler('list_custom_posts', async (args) => {
      console.error('[Tool:list_custom_posts] Listing custom posts of type:', args.post_type);
      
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
        if (args.status) params.status = args.status;
        
        const response = await client.client.get(`/wp/v2/${args.post_type}`, params);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                posts: response.data,
                total: parseInt(client.client.lastResponse?.headers?.get('X-WP-Total') || '0', 10),
                totalPages: parseInt(client.client.lastResponse?.headers?.get('X-WP-TotalPages') || '0', 10)
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:list_custom_posts] Error:', error);
        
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
    
    // Register get_custom_post tool handler
    registerToolHandler('get_custom_post', async (args) => {
      console.error('[Tool:get_custom_post] Getting custom post:', args.id, 'of type:', args.post_type);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const response = await client.client.get(`/wp/v2/${args.post_type}/${args.id}`);
        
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
        console.error('[Tool:get_custom_post] Error:', error);
        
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
    
    // Register create_custom_post tool handler
    registerToolHandler('create_custom_post', async (args) => {
      console.error('[Tool:create_custom_post] Creating custom post of type:', args.post_type);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const data = {
          title: args.title,
          content: args.content,
          status: args.status || 'draft'
        };
        
        if (args.excerpt) data.excerpt = args.excerpt;
        if (args.meta) data.meta = args.meta;
        
        const response = await client.client.post(`/wp/v2/${args.post_type}`, data);
        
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
        console.error('[Tool:create_custom_post] Error:', error);
        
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
    
    // Register update_custom_post tool handler
    registerToolHandler('update_custom_post', async (args) => {
      console.error('[Tool:update_custom_post] Updating custom post:', args.id, 'of type:', args.post_type);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const data = {};
        
        if (args.title) data.title = args.title;
        if (args.content) data.content = args.content;
        if (args.excerpt) data.excerpt = args.excerpt;
        if (args.status) data.status = args.status;
        if (args.meta) data.meta = args.meta;
        
        const response = await client.client.put(`/wp/v2/${args.post_type}/${args.id}`, data);
        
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
        console.error('[Tool:update_custom_post] Error:', error);
        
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
    
    // Register delete_custom_post tool handler
    registerToolHandler('delete_custom_post', async (args) => {
      console.error('[Tool:delete_custom_post] Deleting custom post:', args.id, 'of type:', args.post_type);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const params = {};
        if (args.force) params.force = true;
        
        const response = await client.client.delete(`/wp/v2/${args.post_type}/${args.id}`, { params });
        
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
        console.error('[Tool:delete_custom_post] Error:', error);
        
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
