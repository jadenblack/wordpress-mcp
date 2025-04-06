/**
 * Role Management Tools for WordPress MCP Server
 * 
 * This module provides MCP tools for managing WordPress roles and capabilities.
 * It includes tools for listing, creating, updating, and deleting roles,
 * as well as managing role capabilities.
 */
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register role management tools with the MCP server
 * 
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Tool options
 * @param {SiteManager} options.siteManager - The site manager instance
 * @param {Function} options.registerToolHandler - Function to register a tool handler
 */
export function registerRoleTools(server, options) {
  console.error('[Tools] Registering role management tools');
  
  const { siteManager, registerToolHandler } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_roles',
      description: 'List all roles from a WordPress site',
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
      name: 'get_role',
      description: 'Get a role from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          role: {
            type: 'string',
            description: 'Role name (e.g., administrator, editor, author)'
          }
        },
        required: ['role']
      }
    },
    {
      name: 'create_role',
      description: 'Create a new role on a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          role: {
            type: 'string',
            description: 'Role name (slug)'
          },
          display_name: {
            type: 'string',
            description: 'Display name for the role'
          },
          capabilities: {
            type: 'object',
            description: 'Capabilities for the role (key: capability name, value: true/false)'
          },
          clone_from: {
            type: 'string',
            description: 'Existing role to clone capabilities from (optional)'
          }
        },
        required: ['role', 'display_name']
      }
    },
    {
      name: 'update_role',
      description: 'Update a role on a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          role: {
            type: 'string',
            description: 'Role name (slug)'
          },
          display_name: {
            type: 'string',
            description: 'Display name for the role'
          },
          capabilities: {
            type: 'object',
            description: 'Capabilities to add/remove (key: capability name, value: true/false)'
          }
        },
        required: ['role']
      }
    },
    {
      name: 'delete_role',
      description: 'Delete a role from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          role: {
            type: 'string',
            description: 'Role name (slug)'
          },
          reassign_users: {
            type: 'string',
            description: 'Role to reassign users to (optional)'
          }
        },
        required: ['role']
      }
    },
    {
      name: 'add_capability',
      description: 'Add a capability to a role',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          role: {
            type: 'string',
            description: 'Role name (slug)'
          },
          capability: {
            type: 'string',
            description: 'Capability name'
          }
        },
        required: ['role', 'capability']
      }
    },
    {
      name: 'remove_capability',
      description: 'Remove a capability from a role',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          role: {
            type: 'string',
            description: 'Role name (slug)'
          },
          capability: {
            type: 'string',
            description: 'Capability name'
          }
        },
        required: ['role', 'capability']
      }
    },
    {
      name: 'list_capabilities',
      description: 'List all capabilities from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          }
        }
      }
    }
  ];
  
  // Register tool definitions with the server
  console.error('[RoleTools:DEBUG] Checking for centralized registration method');
  console.error('[RoleTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[RoleTools:DEBUG] Using centralized registration method');
    console.error('[RoleTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] Role tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[RoleTools:DEBUG] Falling back to legacy registration method');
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
    // Register list_roles tool handler
    registerToolHandler('list_roles', async (args) => {
      console.error('[Tool:list_roles] Listing roles');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        // WordPress REST API doesn't have a direct endpoint for roles
        // We need to use a custom endpoint or the WordPress internal functions
        // For this, we'll create a custom endpoint using the WordPress REST API
        
        // First, check if our custom endpoint exists
        try {
          const response = await client.client.get('/wp-json/mcp/v1/roles');
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  roles: response.data
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, suggest creating it
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.',
                  instructions: `
To enable role management, you need to add a custom endpoint to your WordPress site.
Create a plugin with the following code:

<?php
/**
 * Plugin Name: MCP Role Management
 * Description: Adds REST API endpoints for role management
 * Version: 1.0
 * Author: MCP
 */

// Register REST API endpoints
add_action('rest_api_init', function () {
    // Get all roles
    register_rest_route('mcp/v1', '/roles', array(
        'methods' => 'GET',
        'callback' => 'mcp_get_roles',
        'permission_callback' => function () {
            return current_user_can('manage_options');
        }
    ));
    
    // Get a specific role
    register_rest_route('mcp/v1', '/roles/(?P<role>[\\w-]+)', array(
        'methods' => 'GET',
        'callback' => 'mcp_get_role',
        'permission_callback' => function () {
            return current_user_can('manage_options');
        }
    ));
    
    // Create a role
    register_rest_route('mcp/v1', '/roles', array(
        'methods' => 'POST',
        'callback' => 'mcp_create_role',
        'permission_callback' => function () {
            return current_user_can('manage_options');
        }
    ));
    
    // Update a role
    register_rest_route('mcp/v1', '/roles/(?P<role>[\\w-]+)', array(
        'methods' => 'PUT',
        'callback' => 'mcp_update_role',
        'permission_callback' => function () {
            return current_user_can('manage_options');
        }
    ));
    
    // Delete a role
    register_rest_route('mcp/v1', '/roles/(?P<role>[\\w-]+)', array(
        'methods' => 'DELETE',
        'callback' => 'mcp_delete_role',
        'permission_callback' => function () {
            return current_user_can('manage_options');
        }
    ));
    
    // Get all capabilities
    register_rest_route('mcp/v1', '/capabilities', array(
        'methods' => 'GET',
        'callback' => 'mcp_get_capabilities',
        'permission_callback' => function () {
            return current_user_can('manage_options');
        }
    ));
});

// Get all roles
function mcp_get_roles() {
    $roles = wp_roles()->roles;
    return new WP_REST_Response($roles, 200);
}

// Get a specific role
function mcp_get_role($request) {
    $role_name = $request['role'];
    $roles = wp_roles()->roles;
    
    if (!isset($roles[$role_name])) {
        return new WP_Error('role_not_found', 'Role not found', array('status' => 404));
    }
    
    return new WP_REST_Response($roles[$role_name], 200);
}

// Create a role
function mcp_create_role($request) {
    $params = $request->get_params();
    
    if (!isset($params['role']) || !isset($params['display_name'])) {
        return new WP_Error('missing_params', 'Missing required parameters', array('status' => 400));
    }
    
    $role = $params['role'];
    $display_name = $params['display_name'];
    $capabilities = isset($params['capabilities']) ? $params['capabilities'] : array();
    $clone_from = isset($params['clone_from']) ? $params['clone_from'] : '';
    
    // Check if role already exists
    if (wp_roles()->is_role($role)) {
        return new WP_Error('role_exists', 'Role already exists', array('status' => 400));
    }
    
    // Clone capabilities from existing role
    if (!empty($clone_from) && wp_roles()->is_role($clone_from)) {
        $clone_role = wp_roles()->get_role($clone_from);
        $capabilities = array_merge($clone_role->capabilities, $capabilities);
    }
    
    // Create the role
    $new_role = add_role($role, $display_name, $capabilities);
    
    if (is_null($new_role)) {
        return new WP_Error('role_creation_failed', 'Failed to create role', array('status' => 500));
    }
    
    return new WP_REST_Response(array(
        'role' => $role,
        'display_name' => $display_name,
        'capabilities' => $capabilities
    ), 201);
}

// Update a role
function mcp_update_role($request) {
    $params = $request->get_params();
    $role_name = $request['role'];
    
    // Check if role exists
    if (!wp_roles()->is_role($role_name)) {
        return new WP_Error('role_not_found', 'Role not found', array('status' => 404));
    }
    
    $role = wp_roles()->get_role($role_name);
    
    // Update display name
    if (isset($params['display_name'])) {
        $display_name = $params['display_name'];
        wp_roles()->roles[$role_name]['name'] = $display_name;
        update_option('wp_user_roles', wp_roles()->roles);
    }
    
    // Update capabilities
    if (isset($params['capabilities']) && is_array($params['capabilities'])) {
        foreach ($params['capabilities'] as $cap => $grant) {
            if ($grant) {
                $role->add_cap($cap);
            } else {
                $role->remove_cap($cap);
            }
        }
    }
    
    return new WP_REST_Response(array(
        'role' => $role_name,
        'display_name' => wp_roles()->roles[$role_name]['name'],
        'capabilities' => wp_roles()->roles[$role_name]['capabilities']
    ), 200);
}

// Delete a role
function mcp_delete_role($request) {
    $role_name = $request['role'];
    $params = $request->get_params();
    
    // Check if role exists
    if (!wp_roles()->is_role($role_name)) {
        return new WP_Error('role_not_found', 'Role not found', array('status' => 404));
    }
    
    // Don't allow deleting administrator role
    if ($role_name === 'administrator') {
        return new WP_Error('cannot_delete_admin', 'Cannot delete administrator role', array('status' => 400));
    }
    
    // Reassign users if specified
    if (isset($params['reassign_users']) && wp_roles()->is_role($params['reassign_users'])) {
        $users = get_users(array('role' => $role_name));
        foreach ($users as $user) {
            $user->set_role($params['reassign_users']);
        }
    }
    
    // Delete the role
    remove_role($role_name);
    
    return new WP_REST_Response(array(
        'status' => 'success',
        'message' => 'Role deleted successfully'
    ), 200);
}

// Get all capabilities
function mcp_get_capabilities() {
    $capabilities = array();
    
    // Get capabilities from all roles
    foreach (wp_roles()->roles as $role) {
        foreach (array_keys($role['capabilities']) as $cap) {
            $capabilities[$cap] = true;
        }
    }
    
    return new WP_REST_Response(array_keys($capabilities), 200);
}
`
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:list_roles] Error:', error);
        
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
    
    // Register get_role tool handler
    registerToolHandler('get_role', async (args) => {
      console.error('[Tool:get_role] Getting role:', args.role);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { role } = args;
        
        try {
          const response = await client.client.get(`/wp-json/mcp/v1/roles/${role}`);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  role: {
                    name: role,
                    display_name: response.data.name,
                    capabilities: response.data.capabilities
                  }
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:get_role] Error:', error);
        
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
    
    // Register create_role tool handler
    registerToolHandler('create_role', async (args) => {
      console.error('[Tool:create_role] Creating role:', args.role);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { role, display_name, capabilities, clone_from } = args;
        
        try {
          const data = {
            role,
            display_name,
            capabilities,
            clone_from
          };
          
          // Filter out undefined values
          Object.keys(data).forEach(key => {
            if (data[key] === undefined) {
              delete data[key];
            }
          });
          
          const response = await client.client.post('/wp-json/mcp/v1/roles', data);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: `Role '${display_name}' created successfully`,
                  role: {
                    name: role,
                    display_name: display_name,
                    capabilities: response.data.capabilities
                  }
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:create_role] Error:', error);
        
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
    
    // Register update_role tool handler
    registerToolHandler('update_role', async (args) => {
      console.error('[Tool:update_role] Updating role:', args.role);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { role, display_name, capabilities } = args;
        
        try {
          const data = {
            display_name,
            capabilities
          };
          
          // Filter out undefined values
          Object.keys(data).forEach(key => {
            if (data[key] === undefined) {
              delete data[key];
            }
          });
          
          const response = await client.client.put(`/wp-json/mcp/v1/roles/${role}`, data);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: `Role '${role}' updated successfully`,
                  role: {
                    name: role,
                    display_name: response.data.display_name,
                    capabilities: response.data.capabilities
                  }
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:update_role] Error:', error);
        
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
    
    // Register delete_role tool handler
    registerToolHandler('delete_role', async (args) => {
      console.error('[Tool:delete_role] Deleting role:', args.role);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { role, reassign_users } = args;
        
        try {
          const params = {};
          if (reassign_users) {
            params.reassign_users = reassign_users;
          }
          
          const response = await client.client.delete(`/wp-json/mcp/v1/roles/${role}`, { params });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: `Role '${role}' deleted successfully`
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:delete_role] Error:', error);
        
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
    
    // Register add_capability tool handler
    registerToolHandler('add_capability', async (args) => {
      console.error('[Tool:add_capability] Adding capability:', args.capability, 'to role:', args.role);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { role, capability } = args;
        
        try {
          // Get the current role
          const roleResponse = await client.client.get(`/wp-json/mcp/v1/roles/${role}`);
          
          // Add the capability
          const capabilities = {
            ...roleResponse.data.capabilities,
            [capability]: true
          };
          
          // Update the role
          const response = await client.client.put(`/wp-json/mcp/v1/roles/${role}`, {
            capabilities: {
              [capability]: true
            }
          });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: `Capability '${capability}' added to role '${role}'`,
                  role: {
                    name: role,
                    display_name: response.data.display_name,
                    capabilities: response.data.capabilities
                  }
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:add_capability] Error:', error);
        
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
    
    // Register remove_capability tool handler
    registerToolHandler('remove_capability', async (args) => {
      console.error('[Tool:remove_capability] Removing capability:', args.capability, 'from role:', args.role);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { role, capability } = args;
        
        try {
          // Update the role
          const response = await client.client.put(`/wp-json/mcp/v1/roles/${role}`, {
            capabilities: {
              [capability]: false
            }
          });
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  message: `Capability '${capability}' removed from role '${role}'`,
                  role: {
                    name: role,
                    display_name: response.data.display_name,
                    capabilities: response.data.capabilities
                  }
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:remove_capability] Error:', error);
        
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
    
    // Register list_capabilities tool handler
    registerToolHandler('list_capabilities', async (args) => {
      console.error('[Tool:list_capabilities] Listing capabilities');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        try {
          const response = await client.client.get('/wp-json/mcp/v1/capabilities');
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  capabilities: response.data
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          // If the endpoint doesn't exist, return an error
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'error',
                  message: 'The custom endpoint for roles is not available. Please install the MCP WordPress plugin to enable role management.'
                }, null, 2)
              }
            ],
            isError: true
          };
        }
      } catch (error) {
        console.error('[Tool:list_capabilities] Error:', error);
        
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
