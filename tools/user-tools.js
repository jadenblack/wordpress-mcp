/**
 * User Management Tools for WordPress MCP Server
 * 
 * This module provides MCP tools for managing WordPress users.
 * It includes tools for creating, retrieving, updating, and deleting users.
 */
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register user management tools with the MCP server
 * 
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Tool options
 * @param {SiteManager} options.siteManager - The site manager instance
 * @param {Function} options.registerToolHandler - Function to register a tool handler
 */
export function registerUserTools(server, options) {
  console.error('[Tools] Registering user management tools');
  
  const { siteManager, registerToolHandler } = options;
  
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
  
  // Register tool definitions with the server
  console.error('[UserTools:DEBUG] Checking for centralized registration method');
  console.error('[UserTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[UserTools:DEBUG] Using centralized registration method');
    console.error('[UserTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] User tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[UserTools:DEBUG] Falling back to legacy registration method');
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
    // Register list_users tool handler
    registerToolHandler('list_users', async (args) => {
      console.error('[Tool:list_users] Listing users');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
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
      } catch (error) {
        console.error('[Tool:list_users] Error:', error);
        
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
    
    // Register get_user tool handler
    registerToolHandler('get_user', async (args) => {
      console.error('[Tool:get_user] Getting user:', args.user_id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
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
      } catch (error) {
        console.error('[Tool:get_user] Error:', error);
        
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
    
    // Register get_current_user tool handler
    registerToolHandler('get_current_user', async (args) => {
      console.error('[Tool:get_current_user] Getting current user');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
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
      } catch (error) {
        console.error('[Tool:get_current_user] Error:', error);
        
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
    
    // Register create_user tool handler
    registerToolHandler('create_user', async (args) => {
      console.error('[Tool:create_user] Creating user:', args.username);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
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
      } catch (error) {
        console.error('[Tool:create_user] Error:', error);
        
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
    
    // Register update_user tool handler
    registerToolHandler('update_user', async (args) => {
      console.error('[Tool:update_user] Updating user:', args.user_id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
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
      } catch (error) {
        console.error('[Tool:update_user] Error:', error);
        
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
    
    // Register delete_user tool handler
    registerToolHandler('delete_user', async (args) => {
      console.error('[Tool:delete_user] Deleting user:', args.user_id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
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
      } catch (error) {
        console.error('[Tool:delete_user] Error:', error);
        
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
