/**
 * Plugin Management Tools for WordPress MCP Server
 * 
 * This module provides MCP tools for managing WordPress plugins.
 * It includes tools for listing, installing, activating, deactivating,
 * updating, and deleting plugins.
 */
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

/**
 * Register plugin management tools with the MCP server
 * 
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Tool options
 * @param {SiteManager} options.siteManager - The site manager instance
 */
export function registerPluginTools(server, options) {
  console.error('[Tools] Registering plugin management tools');
  
  const { siteManager } = options;
  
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
      if (name === 'list_plugins') {
        try {
          // First try the standard WordPress REST API endpoint
          const response = await client.client.get('/wp/v2/plugins');
          
          // Filter plugins by status if requested
          let plugins = response.data;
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
          // If the standard endpoint fails, try our custom endpoint
          try {
            const response = await client.client.get('/wp-json/mcp/v1/plugins');
            
            // Filter plugins by status if requested
            let plugins = response.data;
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

// Get all plugins
function mcp_get_plugins() {
    if (!function_exists('get_plugins')) {
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
    }
    
    $plugins = get_plugins();
    $active_plugins = get_option('active_plugins', array());
    
    $result = array();
    foreach ($plugins as $plugin_path => $plugin_data) {
        $is_active = in_array($plugin_path, $active_plugins);
        $plugin_slug = dirname($plugin_path);
        if ($plugin_slug === '.') {
            $plugin_slug = basename($plugin_path, '.php');
        }
        
        $result[] = array(
            'name' => $plugin_data['Name'],
            'slug' => $plugin_path,
            'plugin_slug' => $plugin_slug,
            'version' => $plugin_data['Version'],
            'description' => $plugin_data['Description'],
            'author' => $plugin_data['Author'],
            'author_uri' => $plugin_data['AuthorURI'],
            'plugin_uri' => $plugin_data['PluginURI'],
            'status' => $is_active ? 'active' : 'inactive',
            'path' => $plugin_path
        );
    }
    
    return new WP_REST_Response($result, 200);
}

// Get a specific plugin
function mcp_get_plugin($request) {
    if (!function_exists('get_plugins')) {
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
    }
    
    $slug = $request['slug'];
    $plugins = get_plugins();
    $active_plugins = get_option('active_plugins', array());
    
    // Find the plugin by slug
    foreach ($plugins as $plugin_path => $plugin_data) {
        $plugin_dir = dirname($plugin_path);
        $plugin_file = basename($plugin_path);
        
        if ($plugin_dir === '.' && $plugin_file === $slug . '.php') {
            // Single file plugin
            $is_active = in_array($plugin_path, $active_plugins);
            
            return new WP_REST_Response(array(
                'name' => $plugin_data['Name'],
                'slug' => $plugin_path,
                'plugin_slug' => $slug,
                'version' => $plugin_data['Version'],
                'description' => $plugin_data['Description'],
                'author' => $plugin_data['Author'],
                'author_uri' => $plugin_data['AuthorURI'],
                'plugin_uri' => $plugin_data['PluginURI'],
                'status' => $is_active ? 'active' : 'inactive',
                'path' => $plugin_path
            ), 200);
        } elseif ($plugin_dir === $slug) {
            // Plugin in a directory
            $is_active = in_array($plugin_path, $active_plugins);
            
            return new WP_REST_Response(array(
                'name' => $plugin_data['Name'],
                'slug' => $plugin_path,
                'plugin_slug' => $slug,
                'version' => $plugin_data['Version'],
                'description' => $plugin_data['Description'],
                'author' => $plugin_data['Author'],
                'author_uri' => $plugin_data['AuthorURI'],
                'plugin_uri' => $plugin_data['PluginURI'],
                'status' => $is_active ? 'active' : 'inactive',
                'path' => $plugin_path
            ), 200);
        }
    }
    
    return new WP_Error('plugin_not_found', 'Plugin not found', array('status' => 404));
}

// Install a plugin
function mcp_install_plugin($request) {
    $params = $request->get_params();
    
    if (!isset($params['plugin_slug']) && !isset($params['plugin_url'])) {
        return new WP_Error('missing_params', 'Missing required parameters', array('status' => 400));
    }
    
    // Include necessary files
    require_once ABSPATH . 'wp-admin/includes/plugin.php';
    require_once ABSPATH . 'wp-admin/includes/plugin-install.php';
    require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
    require_once ABSPATH . 'wp-admin/includes/class-plugin-upgrader.php';
    require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader-skin.php';
    
    // Create a custom upgrader skin that doesn't output anything
    class MCP_Plugin_Installer_Skin extends WP_Upgrader_Skin {
        public function feedback($string, ...$args) {}
        public function header() {}
        public function footer() {}
        public function error($errors) {}
    }
    
    $skin = new MCP_Plugin_Installer_Skin();
    $upgrader = new Plugin_Upgrader($skin);
    
    if (isset($params['plugin_slug'])) {
        // Install from WordPress repository
        $api = plugins_api('plugin_information', array(
            'slug' => $params['plugin_slug'],
            'fields' => array(
                'short_description' => false,
                'sections' => false,
                'requires' => false,
                'rating' => false,
                'ratings' => false,
                'downloaded' => false,
                'last_updated' => false,
                'added' => false,
                'tags' => false,
                'compatibility' => false,
                'homepage' => false,
                'donate_link' => false,
            ),
        ));
        
        if (is_wp_error($api)) {
            return new WP_Error('plugin_api_error', $api->get_error_message(), array('status' => 500));
        }
        
        $result = $upgrader->install($api->download_link);
    } else {
        // Install from URL
        $result = $upgrader->install($params['plugin_url']);
    }
    
    if (is_wp_error($result)) {
        return new WP_Error('plugin_install_error', $result->get_error_message(), array('status' => 500));
    }
    
    if (!$result) {
        return new WP_Error('plugin_install_error', 'Plugin installation failed', array('status' => 500));
    }
    
    // Activate the plugin if requested
    if (isset($params['activate']) && $params['activate']) {
        $plugin_file = $upgrader->plugin_info();
        if ($plugin_file) {
            $activate_result = activate_plugin($plugin_file);
            if (is_wp_error($activate_result)) {
                return new WP_Error('plugin_activation_error', $activate_result->get_error_message(), array('status' => 500));
            }
        }
    }
    
    // Get the installed plugin details
    $plugin_file = $upgrader->plugin_info();
    $plugin_data = get_plugin_data(WP_PLUGIN_DIR . '/' . $plugin_file);
    $active_plugins = get_option('active_plugins', array());
    $is_active = in_array($plugin_file, $active_plugins);
    
    return new WP_REST_Response(array(
        'status' => 'success',
        'message' => 'Plugin installed successfully',
        'plugin' => array(
            'name' => $plugin_data['Name'],
            'slug' => $plugin_file,
            'plugin_slug' => dirname($plugin_file) === '.' ? basename($plugin_file, '.php') : dirname($plugin_file),
            'version' => $plugin_data['Version'],
            'description' => $plugin_data['Description'],
            'author' => $plugin_data['Author'],
            'author_uri' => $plugin_data['AuthorURI'],
            'plugin_uri' => $plugin_data['PluginURI'],
            'status' => $is_active ? 'active' : 'inactive',
            'path' => $plugin_file
        )
    ), 200);
}

// Update a plugin
function mcp_update_plugin($request) {
    $slug = $request['slug'];
    
    // Include necessary files
    require_once ABSPATH . 'wp-admin/includes/plugin.php';
    require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
    require_once ABSPATH . 'wp-admin/includes/class-plugin-upgrader.php';
    require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader-skin.php';
    
    // Find the plugin file
    $plugins = get_plugins();
    $plugin_file = null;
    
    foreach ($plugins as $file => $data) {
        $plugin_dir = dirname($file);
        $plugin_base = basename($file);
        
        if (($plugin_dir === '.' && $plugin_base === $slug . '.php') || $plugin_dir === $slug) {
            $plugin_file = $file;
            break;
        }
    }
    
    if (!$plugin_file) {
        return new WP_Error('plugin_not_found', 'Plugin not found', array('status' => 404));
    }
    
    // Create a custom upgrader skin that doesn't output anything
    class MCP_Plugin_Upgrader_Skin extends WP_Upgrader_Skin {
        public function feedback($string, ...$args) {}
        public function header() {}
        public function footer() {}
        public function error($errors) {}
    }
    
    $skin = new MCP_Plugin_Upgrader_Skin();
    $upgrader = new Plugin_Upgrader($skin);
    
    $result = $upgrader->upgrade($plugin_file);
    
    if (is_wp_error($result)) {
        return new WP_Error('plugin_update_error', $result->get_error_message(), array('status' => 500));
    }
    
    if (!$result) {
        return new WP_Error('plugin_update_error', 'Plugin update failed', array('status' => 500));
    }
    
    // Get the updated plugin details
    $plugin_data = get_plugin_data(WP_PLUGIN_DIR . '/' . $plugin_file);
    $active_plugins = get_option('active_plugins', array());
    $is_active = in_array($plugin_file, $active_plugins);
    
    return new WP_REST_Response(array(
        'status' => 'success',
        'message' => 'Plugin updated successfully',
        'plugin' => array(
            'name' => $plugin_data['Name'],
            'slug' => $plugin_file,
            'plugin_slug' => dirname($plugin_file) === '.' ? basename($plugin_file, '.php') : dirname($plugin_file),
            'version' => $plugin_data['Version'],
            'description' => $plugin_data['Description'],
            'author' => $plugin_data['Author'],
            'author_uri' => $plugin_data['AuthorURI'],
            'plugin_uri' => $plugin_data['PluginURI'],
            'status' => $is_active ? 'active' : 'inactive',
            'path' => $plugin_file
        )
    ), 200);
}

// Activate a plugin
function mcp_activate_plugin($request) {
    $slug = $request['slug'];
    
    // Include necessary files
    require_once ABSPATH . 'wp-admin/includes/plugin.php';
    
    // Find the plugin file
    $plugins = get_plugins();
    $plugin_file = null;
    
    foreach ($plugins as $file => $data) {
        $plugin_dir = dirname($file);
        $plugin_base = basename($file);
        
        if (($plugin_dir === '.' && $plugin_base === $slug . '.php') || $plugin_dir === $slug) {
            $plugin_file = $file;
            break;
        }
    }
    
    if (!$plugin_file) {
        return new WP_Error('plugin_not_found', 'Plugin not found', array('status' => 404));
    }
    
    // Check if the plugin is already active
    if (is_plugin_active($plugin_file)) {
        return new WP_Error('plugin_already_active', 'Plugin is already active', array('status' => 400));
    }
    
    // Activate the plugin
    $result = activate_plugin($plugin_file);
    
    if (is_wp_error($result)) {
        return new WP_Error('plugin_activation_error', $result->get_error_message(), array('status' => 500));
    }
    
    // Get the plugin details
    $plugin_data = get_plugin_data(WP_PLUGIN_DIR . '/' . $plugin_file);
    
    return new WP_REST_Response(array(
        'status' => 'success',
        'message' => 'Plugin activated successfully',
        'plugin' => array(
            'name' => $plugin_data['Name'],
            'slug' => $plugin_file,
            'plugin_slug' => dirname($plugin_file) === '.' ? basename($plugin_file, '.php') : dirname($plugin_file),
            'version' => $plugin_data['Version'],
            'status' => 'active'
        )
    ), 200);
}

// Deactivate a plugin
function mcp_deactivate_plugin($request) {
    $slug = $request['slug'];
    
    // Include necessary files
    require_once ABSPATH . 'wp-admin/includes/plugin.php';
    
    // Find the plugin file
    $plugins = get_plugins();
    $plugin_file = null;
    
    foreach ($plugins as $file => $data) {
        $plugin_dir = dirname($file);
        $plugin_base = basename($file);
        
        if (($plugin_dir === '.' && $plugin_base === $slug . '.php') || $plugin_dir === $slug) {
            $plugin_file = $file;
            break;
        }
    }
    
    if (!$plugin_file) {
        return new WP_Error('plugin_not_found', 'Plugin not found', array('status' => 404));
    }
    
    // Check if the plugin is already inactive
    if (!is_plugin_active($plugin_file)) {
        return new WP_Error('plugin_already_inactive', 'Plugin is already inactive', array('status' => 400));
    }
    
    // Deactivate the plugin
    deactivate_plugins($plugin_file);
    
    // Get the plugin details
    $plugin_data = get_plugin_data(WP_PLUGIN_DIR . '/' . $plugin_file);
    
    return new WP_REST_Response(array(
        'status' => 'success',
        'message' => 'Plugin deactivated successfully',
        'plugin' => array(
            'name' => $plugin_data['Name'],
            'slug' => $plugin_file,
            'plugin_slug' => dirname($plugin_file) === '.' ? basename($plugin_file, '.php') : dirname($plugin_file),
            'version' => $plugin_data['Version'],
            'status' => 'inactive'
        )
    ), 200);
}

// Delete a plugin
function mcp_delete_plugin($request) {
    $slug = $request['slug'];
    
    // Include necessary files
    require_once ABSPATH . 'wp-admin/includes/plugin.php';
    require_once ABSPATH . 'wp-admin/includes/file.php';
    
    // Find the plugin file
    $plugins = get_plugins();
    $plugin_file = null;
    
    foreach ($plugins as $file => $data) {
        $plugin_dir = dirname($file);
        $plugin_base = basename($file);
        
        if (($plugin_dir === '.' && $plugin_base === $slug . '.php') || $plugin_dir === $slug) {
            $plugin_file = $file;
            break;
        }
    }
    
    if (!$plugin_file) {
        return new WP_Error('plugin_not_found', 'Plugin not found', array('status' => 404));
    }
    
    // Get the plugin details before deletion
    $plugin_data = get_plugin_data(WP_PLUGIN_DIR . '/' . $plugin_file);
    $plugin_name = $plugin_data['Name'];
    
    // Deactivate the plugin if it's active
    if (is_plugin_active($plugin_file)) {
        deactivate_plugins($plugin_file);
    }
    
    // Delete the plugin
    $result = delete_plugins(array($plugin_file));
    
    if (is_wp_error($result)) {
        return new WP_Error('plugin_deletion_error', $result->get_error_message(), array('status' => 500));
    }
    
    if (!$result) {
        return new WP_Error('plugin_deletion_error', 'Plugin deletion failed', array('status' => 500));
    }
    
    return new WP_REST_Response(array(
        'status' => 'success',
        'message' => 'Plugin deleted successfully',
        'plugin' => array(
            'name' => $plugin_name,
            'slug' => $plugin_file
        )
    ), 200);
}

// Search plugins in the WordPress repository
function mcp_search_plugins($request) {
    $params = $request->get_params();
    
    if (!isset($params['search_term'])) {
        return new WP_Error('missing_params', 'Missing required parameters', array('status' => 400));
    }
    
    // Include necessary files
    require_once ABSPATH . 'wp-admin/includes/plugin-install.php';
    
    // Search for plugins
    $api_args = array(
        'search' => $params['search_term'],
        'page' => isset($params['page']) ? $params['page'] : 1,
        'per_page' => isset($params['per_page']) ? $params['per_page'] : 10,
        'fields' => array(
            'short_description' => true,
            'description' => false,
            'sections' => false,
            'tested' => true,
            'requires' => true,
            'rating' => true,
            'ratings' => false,
            'downloaded' => true,
            'downloadlink' => true,
            'last_updated' => true,
            'added' => false,
            'tags' => false,
            'compatibility' => false,
            'homepage' => true,
            'versions' => false,
            'donate_link' => false,
            'reviews' => false,
            'banners' => false,
            'icons' => true,
            'active_installs' => true,
            'group' => false,
            'contributors' => false,
        ),
    );
    
    $api = plugins_api('query_plugins', $api_args);
    
    if (is_wp_error($api)) {
        return new WP_Error('plugin_api_error', $api->get_error_message(), array('status' => 500));
    }
    
    return new WP_REST_Response(array(
        'status' => 'success',
        'count' => $api->info['results'],
        'pages' => $api->info['pages'],
        'page' => $api->info['page'],
        'plugins' => $api->plugins
    ), 200);
}
`
                  }, null, 2)
                }
              ]
            };
          }
        }
      }
      
      if (name === 'get_plugin') {
        const { plugin_slug } = args;
        
        try {
          // First try the standard WordPress REST API endpoint
          const response = await client.client.get(`/wp/v2/plugins/${plugin_slug}`);
          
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
            const response = await client.client.get(`/wp-json/mcp/v1/plugins/${plugin_slug}`);
            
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
      }
      
      if (name === 'install_plugin') {
        const { plugin_slug, plugin_url, activate } = args;
        
        try {
          // We need to use our custom endpoint for this
          const data = {
            plugin_slug,
            plugin_url,
            activate: activate || false
          };
          
          // Filter out undefined values
          Object.keys(data).forEach(key => {
            if (data[key] === undefined) {
              delete data[key];
            }
          });
          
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
      }
      
      if (name === 'activate_plugin') {
        const { plugin_slug } = args;
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.post(`/wp-json/mcp/v1/plugins/${plugin_slug}/activate`);
          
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
      }
      
      if (name === 'deactivate_plugin') {
        const { plugin_slug } = args;
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.post(`/wp-json/mcp/v1/plugins/${plugin_slug}/deactivate`);
          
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
      }
      
      if (name === 'update_plugin') {
        const { plugin_slug } = args;
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.put(`/wp-json/mcp/v1/plugins/${plugin_slug}`);
          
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
      }
      
      if (name === 'delete_plugin') {
        const { plugin_slug } = args;
        
        try {
          // We need to use our custom endpoint for this
          const response = await client.client.delete(`/wp-json/mcp/v1/plugins/${plugin_slug}`);
          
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
      }
      
      if (name === 'search_plugins') {
        const { search_term, page, per_page } = args;
        
        try {
          // We need to use our custom endpoint for this
          const params = {
            search_term,
            page: page || 1,
            per_page: per_page || 10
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
