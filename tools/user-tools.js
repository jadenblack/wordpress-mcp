/**
 * User Management Tools for WordPress MCP Server
 * 
 * This module provides MCP tools for managing WordPress users.
 * It includes tools for creating, retrieving, updating, and deleting users.
 */
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register user management tools with the MCP server
 * 
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Tool options
 * @param {SiteManager} options.siteManager - The site manager instance
 */
export function registerUserTools(server, options) {
  console.error('[Tools] Registering user management tools');
  
  const { siteManager } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_users',
      description: 'List users from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          per_page: {
            type: 'integer',
            description: 'Number of users to return per page',
            default: 10
          },
          page: {
            type: 'integer',
            description: 'Page number',
            default: 1
          },
          search: {
            type: 'string',
            description: 'Search term'
          },
          role: {
            type: 'string',
            description: 'User role'
          },
          order: {
            type: 'string',
            description: 'Order (asc or desc)',
            enum: ['asc', 'desc'],
            default: 'asc'
          },
          orderby: {
            type: 'string',
            description: 'Order by field',
            enum: ['name', 'id', 'registered_date', 'email'],
            default: 'name'
          }
        }
      }
    },
    {
      name: 'get_user',
      description: 'Get a user from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          user_id: {
            type: 'integer',
            description: 'User ID'
          }
        },
        required: ['user_id']
      }
    },
    {
      name: 'get_current_user',
      description: 'Get the current user from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          }
        }
      }
    },
    {
      name: 'create_user',
      description: 'Create a user on a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          username: {
            type: 'string',
            description: 'Username'
          },
          email: {
            type: 'string',
            description: 'Email address'
          },
          password: {
            type: 'string',
            description: 'Password'
          },
          first_name: {
            type: 'string',
            description: 'First name'
          },
          last_name: {
            type: 'string',
            description: 'Last name'
          },
          roles: {
            type: 'array',
            description: 'User roles',
            items: {
              type: 'string'
            }
          },
          description: {
            type: 'string',
            description: 'User description'
          }
        },
        required: ['username', 'email', 'password']
      }
    },
    {
      name: 'update_user',
      description: 'Update a user on a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          user_id: {
            type: 'integer',
            description: 'User ID'
          },
          email: {
            type: 'string',
            description: 'Email address'
          },
          password: {
            type: 'string',
            description: 'Password'
          },
          first_name: {
            type: 'string',
            description: 'First name'
          },
          last_name: {
            type: 'string',
            description: 'Last name'
          },
          roles: {
            type: 'array',
            description: 'User roles',
            items: {
              type: 'string'
            }
          },
          description: {
            type: 'string',
            description: 'User description'
          }
        },
        required: ['user_id']
      }
    },
    {
      name: 'delete_user',
      description: 'Delete a user from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          user_id: {
            type: 'integer',
            description: 'User ID'
          },
          reassign: {
            type: 'integer',
            description: 'User ID to reassign posts to'
          },
          force: {
            type: 'boolean',
            description: 'Whether to bypass trash and force deletion',
            default: false
          }
        },
        required: ['user_id']
      }
    }
  ];
  
  // Register the tools with the server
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
      if (name === 'list_users') {
        const { per_page, page, search, role, order, orderby } = args;
        
        // Build query parameters
        const params = {
          per_page,
          page,
          search,
          role,
          order,
          orderby
        };
        
        // Filter out undefined values
        Object.keys(params).forEach(key => {
          if (params[key] === undefined) {
            delete params[key];
          }
        });
        
        // Get users
        const users = await client.client.get('/wp/v2/users', params);
        
        // Get total users and pages from headers
        const totalUsers = parseInt(client.client.lastResponse?.headers?.get('X-WP-Total') || '0', 10);
        const totalPages = parseInt(client.client.lastResponse?.headers?.get('X-WP-TotalPages') || '0', 10);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                count: users.length,
                total: totalUsers,
                total_pages: totalPages,
                current_page: page || 1,
                users: users.map(user => ({
                  id: user.id,
                  username: user.username,
                  name: user.name,
                  email: user.email,
                  url: user.url,
                  description: user.description,
                  link: user.link,
                  roles: user.roles,
                  registered_date: user.registered_date
                }))
              }, null, 2)
            }
          ]
        };
      }
      
      if (name === 'get_user') {
        const { user_id } = args;
        
        // Get user
        const user = await client.client.get(`/wp/v2/users/${user_id}`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                user: {
                  id: user.id,
                  username: user.username,
                  name: user.name,
                  first_name: user.first_name,
                  last_name: user.last_name,
                  email: user.email,
                  url: user.url,
                  description: user.description,
                  link: user.link,
                  roles: user.roles,
                  registered_date: user.registered_date,
                  capabilities: user.capabilities
                }
              }, null, 2)
            }
          ]
        };
      }
      
      if (name === 'get_current_user') {
        // Get current user
        const user = await client.client.get('/wp/v2/users/me');
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                user: {
                  id: user.id,
                  username: user.username,
                  name: user.name,
                  first_name: user.first_name,
                  last_name: user.last_name,
                  email: user.email,
                  url: user.url,
                  description: user.description,
                  link: user.link,
                  roles: user.roles,
                  registered_date: user.registered_date,
                  capabilities: user.capabilities
                }
              }, null, 2)
            }
          ]
        };
      }
      
      if (name === 'create_user') {
        const { username, email, password, first_name, last_name, roles, description } = args;
        
        // Build user data
        const userData = {
          username,
          email,
          password,
          first_name,
          last_name,
          roles,
          description
        };
        
        // Filter out undefined values
        Object.keys(userData).forEach(key => {
          if (userData[key] === undefined) {
            delete userData[key];
          }
        });
        
        // Create user
        const user = await client.client.post('/wp/v2/users', userData);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                message: `User '${username}' created successfully`,
                user: {
                  id: user.id,
                  username: user.username,
                  name: user.name,
                  email: user.email,
                  roles: user.roles
                }
              }, null, 2)
            }
          ]
        };
      }
      
      if (name === 'update_user') {
        const { user_id, email, password, first_name, last_name, roles, description } = args;
        
        // Build user data
        const userData = {
          email,
          password,
          first_name,
          last_name,
          roles,
          description
        };
        
        // Filter out undefined values
        Object.keys(userData).forEach(key => {
          if (userData[key] === undefined) {
            delete userData[key];
          }
        });
        
        // Update user
        const user = await client.client.put(`/wp/v2/users/${user_id}`, userData);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                message: 'User updated successfully',
                user: {
                  id: user.id,
                  username: user.username,
                  name: user.name,
                  email: user.email,
                  roles: user.roles
                }
              }, null, 2)
            }
          ]
        };
      }
      
      if (name === 'delete_user') {
        const { user_id, reassign, force } = args;
        
        // Build query parameters
        const params = {
          force,
          reassign
        };
        
        // Filter out undefined values
        Object.keys(params).forEach(key => {
          if (params[key] === undefined) {
            delete params[key];
          }
        });
        
        // Delete user
        const user = await client.client.delete(`/wp/v2/users/${user_id}`, params);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                message: 'User deleted successfully',
                user: {
                  id: user.id,
                  username: user.username,
                  name: user.name
                }
              }, null, 2)
            }
          ]
        };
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
