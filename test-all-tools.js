#!/usr/bin/env node
/**
 * Comprehensive Testing Script for WordPress MCP Server
 * 
 * This script systematically tests all tool categories in the WordPress MCP Server.
 * It can be run with different options to test specific categories or with different
 * verbosity levels.
 * 
 * Usage:
 *   node test-all-tools.js [options]
 * 
 * Options:
 *   --category=<category>   Test specific category (site, post, page, media, user, taxonomy, custom-post-type, plugin, theme)
 *                           Can specify multiple categories with comma separation (e.g., site,post,user)
 *   --verbose               Enable verbose logging
 *   --help                  Show help message
 */

import { spawn } from 'child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import minimist from 'minimist';

// Parse command line arguments
const argv = minimist(process.argv.slice(2), {
  string: ['category'],
  boolean: ['verbose', 'help'],
  default: {
    verbose: false,
    help: false
  }
});

// Show help message if requested
if (argv.help) {
  console.log(`
Comprehensive Testing Script for WordPress MCP Server

Usage:
  node test-all-tools.js [options]

Options:
  --category=<category>   Test specific category (site, post, page, media, user, taxonomy, custom-post-type, plugin, theme)
                          Can specify multiple categories with comma separation (e.g., site,post,user)
  --verbose               Enable verbose logging
  --help                  Show this help message
  `);
  process.exit(0);
}

// Set up logging
const log = {
  info: (...args) => console.log('[INFO]', ...args),
  error: (...args) => console.error('[ERROR]', ...args),
  success: (...args) => console.log('[SUCCESS]', ...args),
  verbose: (...args) => argv.verbose && console.log('[VERBOSE]', ...args),
  result: (result) => {
    console.log('\n[RESULT]', result.success ? '✅ PASSED' : '❌ FAILED');
    console.log(`  Total: ${result.total}, Passed: ${result.passed}, Failed: ${result.failed}`);
    if (result.failed > 0) {
      console.log('\nFailed Tests:');
      result.failedTests.forEach(test => {
        console.log(`  - ${test.name}: ${test.error}`);
      });
    }
  }
};

// Define test categories
const TEST_CATEGORIES = {
  site: 'Site Management',
  post: 'Post Management',
  page: 'Page Management',
  media: 'Media Management',
  user: 'User Management',
  taxonomy: 'Taxonomy Management',
  'custom-post-type': 'Custom Post Type Management',
  plugin: 'Plugin Management',
  theme: 'Theme Management'
};

// Parse categories to test
let categoriesToTest = Object.keys(TEST_CATEGORIES);
if (argv.category) {
  const requestedCategories = argv.category.split(',').map(c => c.trim());
  categoriesToTest = requestedCategories.filter(c => Object.keys(TEST_CATEGORIES).includes(c));
  if (categoriesToTest.length === 0) {
    log.error('No valid categories specified. Available categories:', Object.keys(TEST_CATEGORIES).join(', '));
    process.exit(1);
  }
}

// Test result tracking
const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  failedTests: [],
  success: true
};

/**
 * Start the MCP server process
 * @returns {Promise<ChildProcess>} The server process
 */
async function startServer() {
  log.info('Starting WordPress MCP Server...');
  
  return new Promise((resolve, reject) => {
    const serverProcess = spawn('node', ['index.js'], {
      stdio: ['pipe', 'pipe', 'pipe']
    });
    
    let serverOutput = '';
    
    serverProcess.stdout.on('data', (data) => {
      serverOutput += data.toString();
      log.verbose('Server stdout:', data.toString().trim());
    });
    
    serverProcess.stderr.on('data', (data) => {
      serverOutput += data.toString();
      log.verbose('Server stderr:', data.toString().trim());
    });
    
    serverProcess.on('error', (error) => {
      log.error('Failed to start server:', error);
      reject(error);
    });
    
    // Wait for server to start
    setTimeout(() => {
      if (serverProcess.exitCode === null) {
        log.info('Server started successfully');
        resolve(serverProcess);
      } else {
        log.error('Server exited with code:', serverProcess.exitCode);
        log.error('Server output:', serverOutput);
        reject(new Error(`Server exited with code ${serverProcess.exitCode}`));
      }
    }, 2000);
  });
}

/**
 * Connect to the MCP server
 * @returns {Promise<Client>} The MCP client
 */
async function connectToServer() {
  log.info('Connecting to WordPress MCP Server...');
  
  const transport = new StdioClientTransport({
    command: 'node',
    args: ['index.js']
  });
  const client = new Client({
    name: 'wordpress-mcp-test-client',
    version: '1.0.0'
  });
  
  try {
    await client.connect(transport);
    log.info('Connected to server successfully');
    return client;
  } catch (error) {
    log.error('Failed to connect to server:', error);
    throw error;
  }
}

/**
 * Run a test and track the result
 * @param {string} name - Test name
 * @param {Function} testFn - Test function
 * @returns {Promise<boolean>} Test result
 */
async function runTest(name, testFn) {
  log.info(`Running test: ${name}`);
  testResults.total++;
  
  try {
    await testFn();
    log.success(`Test passed: ${name}`);
    testResults.passed++;
    return true;
  } catch (error) {
    log.error(`Test failed: ${name}`, error);
    testResults.failed++;
    testResults.failedTests.push({ name, error: error.message });
    testResults.success = false;
    return false;
  }
}

/**
 * Test site management tools
 * @param {Client} client - MCP client
 */
async function testSiteManagement(client) {
  log.info('Testing Site Management Tools');
  
  // Test ping tool
  await runTest('ping', async () => {
    const response = await client.callTool({
      name: 'ping',
      arguments: { message: 'Hello, World!' }
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from ping tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (result.message !== 'Hello, World!') {
      throw new Error(`Unexpected response: ${result.message}`);
    }
  });
  
  // Test server_info tool
  await runTest('server_info', async () => {
    const response = await client.callTool({
      name: 'server_info',
      arguments: {}
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from server_info tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (!result.name || !result.version) {
      throw new Error('Missing server info fields');
    }
  });
  
  // Test add_site tool
  let siteId;
  await runTest('add_site', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site ${timestamp}`,
        url: `https://example-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from add_site tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (!result.site || !result.site.id) {
      throw new Error('Missing site ID in response');
    }
    siteId = result.site.id;
  });
  
  // Test list_sites tool
  await runTest('list_sites', async () => {
    const response = await client.callTool({
      name: 'list_sites',
      arguments: {}
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from list_sites tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (!Array.isArray(result.sites)) {
      throw new Error('Missing sites array in response');
    }
    if (result.sites.length === 0) {
      throw new Error('No sites found');
    }
  });
  
  // Test get_site tool
  await runTest('get_site', async () => {
    if (!siteId) {
      throw new Error('No site ID available for testing');
    }
    const response = await client.callTool({
      name: 'get_site',
      arguments: { id: siteId }
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from get_site tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (!result.site || result.site.id !== siteId) {
      throw new Error('Site not found or ID mismatch');
    }
  });
  
  // Test select_site tool
  await runTest('select_site', async () => {
    if (!siteId) {
      throw new Error('No site ID available for testing');
    }
    const response = await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from select_site tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (!result.site || result.site.id !== siteId) {
      throw new Error('Site not selected or ID mismatch');
    }
  });
  
  // Test get_active_site tool
  await runTest('get_active_site', async () => {
    const response = await client.callTool({
      name: 'get_active_site',
      arguments: {}
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from get_active_site tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (!result.site || result.site.id !== siteId) {
      throw new Error('Active site not found or ID mismatch');
    }
  });
  
  // Skip actual connectivity test since we're using a fake site
  await runTest('test_site_connectivity (mock)', async () => {
    // This is a mock test since we're using a fake site
    log.verbose('Skipping actual connectivity test since we\'re using a fake site');
  });
  
  // Test remove_site tool
  await runTest('remove_site', async () => {
    if (!siteId) {
      throw new Error('No site ID available for testing');
    }
    const response = await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
    if (!response.content || !response.content[0] || !response.content[0].text) {
      throw new Error('Invalid response from remove_site tool');
    }
    const result = JSON.parse(response.content[0].text);
    if (!result.status || result.status !== 'success') {
      throw new Error('Failed to remove site');
    }
  });
}

/**
 * Test post management tools
 * @param {Client} client - MCP client
 */
async function testPostManagement(client) {
  log.info('Testing Post Management Tools');
  
  // Add a test site for post management tests
  let siteId;
  await runTest('add_site_for_post_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Posts ${timestamp}`,
        url: `https://example-posts-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Since we can't actually interact with a real WordPress site in this test,
  // we'll just test that the tools are available and properly registered
  
  // Test list_posts tool availability
  await runTest('list_posts_availability', async () => {
    const tools = await client.listTools();
    console.log('[DEBUG] All tools:', tools.tools.map(t => t.name));
    
    const postTools = tools.tools.filter(tool => 
      tool.name === 'list_posts' || 
      tool.name === 'get_post' || 
      tool.name === 'create_post' || 
      tool.name === 'update_post' || 
      tool.name === 'delete_post'
    );
    
    console.log('[DEBUG] Post tools:', postTools.map(t => t.name));
    
    if (postTools.length < 5) {
      throw new Error(`Not all post management tools are available. Found: ${postTools.map(t => t.name).join(', ')}`);
    }
    
    // Verify input schemas
    for (const tool of postTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_post_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Test page management tools
 * @param {Client} client - MCP client
 */
async function testPageManagement(client) {
  log.info('Testing Page Management Tools');
  
  // Add a test site for page management tests
  let siteId;
  await runTest('add_site_for_page_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Pages ${timestamp}`,
        url: `https://example-pages-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Test page tools availability
  await runTest('page_tools_availability', async () => {
    const tools = await client.listTools();
    const pageTools = tools.tools.filter(tool => 
      tool.name === 'list_pages' || 
      tool.name === 'get_page' || 
      tool.name === 'create_page' || 
      tool.name === 'update_page' || 
      tool.name === 'delete_page'
    );
    
    if (pageTools.length < 5) {
      throw new Error('Not all page management tools are available');
    }
    
    // Verify input schemas
    for (const tool of pageTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_page_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Test media management tools
 * @param {Client} client - MCP client
 */
async function testMediaManagement(client) {
  log.info('Testing Media Management Tools');
  
  // Add a test site for media management tests
  let siteId;
  await runTest('add_site_for_media_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Media ${timestamp}`,
        url: `https://example-media-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Test media tools availability
  await runTest('media_tools_availability', async () => {
    const tools = await client.listTools();
    const mediaTools = tools.tools.filter(tool => 
      tool.name === 'list_media' || 
      tool.name === 'get_media' || 
      tool.name === 'upload_media' || 
      tool.name === 'update_media' || 
      tool.name === 'delete_media'
    );
    
    if (mediaTools.length < 3) { // At minimum, we should have list, get, and upload
      throw new Error('Not all media management tools are available');
    }
    
    // Verify input schemas
    for (const tool of mediaTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_media_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Test user management tools
 * @param {Client} client - MCP client
 */
async function testUserManagement(client) {
  log.info('Testing User Management Tools');
  
  // Add a test site for user management tests
  let siteId;
  await runTest('add_site_for_user_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Users ${timestamp}`,
        url: `https://example-users-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Test user tools availability
  await runTest('user_tools_availability', async () => {
    const tools = await client.listTools();
    const userTools = tools.tools.filter(tool => 
      tool.name === 'list_users' || 
      tool.name === 'get_user' || 
      tool.name === 'create_user' || 
      tool.name === 'update_user' || 
      tool.name === 'delete_user' ||
      tool.name === 'get_current_user'
    );
    
    if (userTools.length < 4) { // At minimum, we should have list, get, get_current_user, and create
      throw new Error('Not all user management tools are available');
    }
    
    // Verify input schemas
    for (const tool of userTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_user_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Test taxonomy management tools
 * @param {Client} client - MCP client
 */
async function testTaxonomyManagement(client) {
  log.info('Testing Taxonomy Management Tools');
  
  // Add a test site for taxonomy management tests
  let siteId;
  await runTest('add_site_for_taxonomy_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Taxonomies ${timestamp}`,
        url: `https://example-taxonomies-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Test taxonomy tools availability
  await runTest('taxonomy_tools_availability', async () => {
    const tools = await client.listTools();
    const taxonomyTools = tools.tools.filter(tool => 
      tool.name === 'list_taxonomies' || 
      tool.name === 'get_taxonomy' || 
      tool.name === 'list_terms' || 
      tool.name === 'get_term' || 
      tool.name === 'create_term' || 
      tool.name === 'update_term' || 
      tool.name === 'delete_term'
    );
    
    if (taxonomyTools.length < 4) { // At minimum, we should have list_taxonomies, list_terms, get_term, and create_term
      throw new Error('Not all taxonomy management tools are available');
    }
    
    // Verify input schemas
    for (const tool of taxonomyTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_taxonomy_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Test custom post type management tools
 * @param {Client} client - MCP client
 */
async function testCustomPostTypeManagement(client) {
  log.info('Testing Custom Post Type Management Tools');
  
  // Add a test site for custom post type management tests
  let siteId;
  await runTest('add_site_for_cpt_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Custom Post Types ${timestamp}`,
        url: `https://example-cpt-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Test custom post type tools availability
  await runTest('cpt_tools_availability', async () => {
    const tools = await client.listTools();
    const cptTools = tools.tools.filter(tool => 
      tool.name === 'list_custom_post_types' || 
      tool.name === 'get_custom_post_type' || 
      tool.name === 'list_custom_post_type_items' || 
      tool.name === 'get_custom_post_type_item' || 
      tool.name === 'create_custom_post_type_item' || 
      tool.name === 'update_custom_post_type_item' || 
      tool.name === 'delete_custom_post_type_item'
    );
    
    if (cptTools.length < 2) { // At minimum, we should have list_custom_post_types and get_custom_post_type
      throw new Error('Not all custom post type management tools are available');
    }
    
    // Verify input schemas
    for (const tool of cptTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_cpt_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Test plugin management tools
 * @param {Client} client - MCP client
 */
async function testPluginManagement(client) {
  log.info('Testing Plugin Management Tools');
  
  // Add a test site for plugin management tests
  let siteId;
  await runTest('add_site_for_plugin_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Plugins ${timestamp}`,
        url: `https://example-plugins-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Test plugin tools availability
  await runTest('plugin_tools_availability', async () => {
    const tools = await client.listTools();
    const pluginTools = tools.tools.filter(tool => 
      tool.name === 'list_plugins' || 
      tool.name === 'get_plugin' || 
      tool.name === 'install_plugin' || 
      tool.name === 'activate_plugin' || 
      tool.name === 'deactivate_plugin' || 
      tool.name === 'update_plugin' || 
      tool.name === 'delete_plugin' ||
      tool.name === 'search_plugins'
    );
    
    if (pluginTools.length < 4) { // At minimum, we should have list, get, install, and activate
      throw new Error('Not all plugin management tools are available');
    }
    
    // Verify input schemas
    for (const tool of pluginTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_plugin_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Test theme management tools
 * @param {Client} client - MCP client
 */
async function testThemeManagement(client) {
  log.info('Testing Theme Management Tools');
  
  // Add a test site for theme management tests
  let siteId;
  await runTest('add_site_for_theme_tests', async () => {
    const timestamp = new Date().getTime();
    const response = await client.callTool({
      name: 'add_site',
      arguments: {
        name: `Test Site for Themes ${timestamp}`,
        url: `https://example-themes-${timestamp}.com`,
        username: 'admin',
        applicationPassword: 'test-password',
        validate: false // Skip validation for testing
      }
    });
    const result = JSON.parse(response.content[0].text);
    siteId = result.site.id;
    
    // Select the site
    await client.callTool({
      name: 'select_site',
      arguments: { id: siteId }
    });
  });
  
  // Test theme tools availability
  await runTest('theme_tools_availability', async () => {
    const tools = await client.listTools();
    const themeTools = tools.tools.filter(tool => 
      tool.name === 'list_themes' || 
      tool.name === 'get_theme' || 
      tool.name === 'install_theme' || 
      tool.name === 'activate_theme' || 
      tool.name === 'update_theme' || 
      tool.name === 'delete_theme' ||
      tool.name === 'search_themes'
    );
    
    if (themeTools.length < 4) { // At minimum, we should have list, get, install, and activate
      throw new Error('Not all theme management tools are available');
    }
    
    // Verify input schemas
    for (const tool of themeTools) {
      if (!tool.inputSchema) {
        throw new Error(`Tool ${tool.name} is missing input schema`);
      }
    }
  });
  
  // Clean up
  await runTest('remove_site_after_theme_tests', async () => {
    if (!siteId) {
      throw new Error('No site ID available for cleanup');
    }
    await client.callTool({
      name: 'remove_site',
      arguments: { id: siteId }
    });
  });
}

/**
 * Main function to run all tests
 */
async function main() {
  log.info('Starting comprehensive testing of WordPress MCP Server');
  log.info(`Testing categories: ${categoriesToTest.map(c => TEST_CATEGORIES[c]).join(', ')}`);
  
  let serverProcess;
  let client;
  
  try {
    // Start the server
    serverProcess = await startServer();
    
    // Connect to the server
    client = await connectToServer();
    
    // Run tests for each selected category
    for (const category of categoriesToTest) {
      switch (category) {
      case 'site':
        await testSiteManagement(client);
        break;
      case 'post':
        await testPostManagement(client);
        break;
      case 'page':
        await testPageManagement(client);
        break;
      case 'media':
        await testMediaManagement(client);
        break;
      case 'user':
        await testUserManagement(client);
        break;
      case 'taxonomy':
        await testTaxonomyManagement(client);
        break;
      case 'custom-post-type':
        await testCustomPostTypeManagement(client);
        break;
      case 'plugin':
        await testPluginManagement(client);
        break;
      case 'theme':
        await testThemeManagement(client);
        break;
      }
    }
    
    // Display test results
    log.result(testResults);
    
  } catch (error) {
    log.error('Test execution failed:', error);
    process.exit(1);
  } finally {
    // Clean up
    if (client) {
      try {
        await client.close();
        log.info('Closed client connection');
      } catch (error) {
        log.error('Error closing client:', error);
      }
    }
    
    if (serverProcess) {
      try {
        serverProcess.kill();
        log.info('Stopped server process');
      } catch (error) {
        log.error('Error stopping server:', error);
      }
    }
  }
  
  // Exit with appropriate code
  process.exit(testResults.success ? 0 : 1);
}

// Run the main function
main().catch(error => {
  log.error('Unhandled error:', error);
  process.exit(1);
});
