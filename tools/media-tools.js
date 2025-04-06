/**
 * Media Management Tools for WordPress MCP Server
 * 
 * This module provides MCP tools for managing WordPress media files.
 * It includes tools for uploading, retrieving, and deleting media.
 */
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs-extra';
import path from 'path';

/**
 * Register media management tools with the MCP server
 * 
 * @param {Server} server - The MCP server instance
 * @param {Object} options - Tool options
 * @param {SiteManager} options.siteManager - The site manager instance
 * @param {Function} options.registerToolHandler - Function to register a tool handler
 */
export function registerMediaTools(server, options) {
  console.error('[Tools] Registering media management tools');
  
  const { siteManager, registerToolHandler } = options;
  
  // Define the tools
  const tools = [
    {
      name: 'list_media',
      description: 'List media from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          per_page: {
            type: 'integer',
            description: 'Number of media items to return per page',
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
          media_type: {
            type: 'string',
            description: 'Media type',
            enum: ['image', 'video', 'audio', 'application']
          },
          order: {
            type: 'string',
            description: 'Order (asc or desc)',
            enum: ['asc', 'desc'],
            default: 'desc'
          },
          orderby: {
            type: 'string',
            description: 'Order by field',
            enum: ['date', 'title', 'id'],
            default: 'date'
          }
        }
      }
    },
    {
      name: 'get_media',
      description: 'Get a media item from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          media_id: {
            type: 'integer',
            description: 'Media ID'
          }
        },
        required: ['media_id']
      }
    },
    {
      name: 'upload_media',
      description: 'Upload a media file to a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          file_path: {
            type: 'string',
            description: 'Path to the file to upload'
          },
          title: {
            type: 'string',
            description: 'Media title'
          },
          alt_text: {
            type: 'string',
            description: 'Alternative text for the media'
          },
          caption: {
            type: 'string',
            description: 'Media caption'
          },
          description: {
            type: 'string',
            description: 'Media description'
          }
        },
        required: ['file_path']
      }
    },
    {
      name: 'update_media',
      description: 'Update a media item on a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          media_id: {
            type: 'integer',
            description: 'Media ID'
          },
          title: {
            type: 'string',
            description: 'Media title'
          },
          alt_text: {
            type: 'string',
            description: 'Alternative text for the media'
          },
          caption: {
            type: 'string',
            description: 'Media caption'
          },
          description: {
            type: 'string',
            description: 'Media description'
          }
        },
        required: ['media_id']
      }
    },
    {
      name: 'delete_media',
      description: 'Delete a media item from a WordPress site',
      inputSchema: {
        type: 'object',
        properties: {
          site_id: {
            type: 'string',
            description: 'Site ID (defaults to active site if not provided)'
          },
          media_id: {
            type: 'integer',
            description: 'Media ID'
          },
          force: {
            type: 'boolean',
            description: 'Whether to bypass trash and force deletion',
            default: false
          }
        },
        required: ['media_id']
      }
    }
  ];
  
  // Register tool definitions with the server
  console.error('[MediaTools:DEBUG] Checking for centralized registration method');
  console.error('[MediaTools:DEBUG] server.registerToolDefinitions exists:', typeof server.registerToolDefinitions === 'function');
  
  if (typeof server.registerToolDefinitions === 'function') {
    // Use the new centralized registration method if available
    console.error('[MediaTools:DEBUG] Using centralized registration method');
    console.error('[MediaTools:DEBUG] Registering tools:', tools.map(t => t.name).join(', '));
    server.registerToolDefinitions(tools);
    console.error('[ListTools] Media tools registered using centralized method:', tools.map(t => t.name));
  } else {
    // Fall back to the old method for backward compatibility
    console.error('[MediaTools:DEBUG] Falling back to legacy registration method');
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
    // Register list_media tool handler
    registerToolHandler('list_media', async (args) => {
      console.error('[Tool:list_media] Listing media');
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { per_page, page, search, media_type, order, orderby } = args;
        
        // Build query parameters
        const params = {
          per_page,
          page,
          search,
          media_type,
          order,
          orderby
        };
        
        // Filter out undefined values
        Object.keys(params).forEach(key => {
          if (params[key] === undefined) {
            delete params[key];
          }
        });
        
        // Get media
        const media = await client.client.get('/wp/v2/media', params);
        
        // Get total media and pages from headers
        const totalMedia = parseInt(client.client.lastResponse?.headers?.get('X-WP-Total') || '0', 10);
        const totalPages = parseInt(client.client.lastResponse?.headers?.get('X-WP-TotalPages') || '0', 10);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                count: media.length,
                total: totalMedia,
                total_pages: totalPages,
                current_page: page || 1,
                media: media.map(item => ({
                  id: item.id,
                  title: item.title.rendered,
                  date: item.date,
                  modified: item.modified,
                  slug: item.slug,
                  type: item.media_type,
                  mime_type: item.mime_type,
                  source_url: item.source_url,
                  alt_text: item.alt_text,
                  caption: item.caption?.rendered,
                  description: item.description?.rendered,
                  media_details: item.media_details
                }))
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:list_media] Error:', error);
        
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
    
    // Register get_media tool handler
    registerToolHandler('get_media', async (args) => {
      console.error('[Tool:get_media] Getting media:', args.media_id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { media_id } = args;
        
        // Get media
        const media = await client.client.get(`/wp/v2/media/${media_id}`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                media: {
                  id: media.id,
                  title: media.title.rendered,
                  date: media.date,
                  modified: media.modified,
                  slug: media.slug,
                  type: media.media_type,
                  mime_type: media.mime_type,
                  source_url: media.source_url,
                  alt_text: media.alt_text,
                  caption: media.caption?.rendered,
                  description: media.description?.rendered,
                  media_details: media.media_details
                }
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:get_media] Error:', error);
        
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
    
    // Register upload_media tool handler
    registerToolHandler('upload_media', async (args) => {
      console.error('[Tool:upload_media] Uploading media:', args.file_path);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { file_path, title, alt_text, caption, description } = args;
        
        // Check if file exists
        if (!fs.existsSync(file_path)) {
          throw new Error(`File not found: ${file_path}`);
        }
        
        // Read file
        const fileData = fs.readFileSync(file_path);
        const fileName = path.basename(file_path);
        
        // Get file mime type based on extension
        const extension = path.extname(file_path).toLowerCase();
        let mimeType = 'application/octet-stream';
        
        if (['.jpg', '.jpeg'].includes(extension)) {
          mimeType = 'image/jpeg';
        } else if (extension === '.png') {
          mimeType = 'image/png';
        } else if (extension === '.gif') {
          mimeType = 'image/gif';
        } else if (extension === '.webp') {
          mimeType = 'image/webp';
        } else if (extension === '.svg') {
          mimeType = 'image/svg+xml';
        } else if (extension === '.mp4') {
          mimeType = 'video/mp4';
        } else if (extension === '.mp3') {
          mimeType = 'audio/mpeg';
        } else if (extension === '.pdf') {
          mimeType = 'application/pdf';
        } else if (extension === '.doc' || extension === '.docx') {
          mimeType = 'application/msword';
        }
        
        // Upload media
        const media = await client.client.post('/wp/v2/media', fileData, {}, {
          headers: {
            'Content-Type': mimeType,
            'Content-Disposition': `attachment; filename="${fileName}"`
          }
        });
        
        // Update media if additional fields are provided
        if (title || alt_text || caption || description) {
          const updateData = {};
          
          if (title) {
            updateData.title = title;
          }
          
          if (alt_text) {
            updateData.alt_text = alt_text;
          }
          
          if (caption) {
            updateData.caption = caption;
          }
          
          if (description) {
            updateData.description = description;
          }
          
          await client.client.post(`/wp/v2/media/${media.id}`, updateData);
        }
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                message: 'Media uploaded successfully',
                media: {
                  id: media.id,
                  title: media.title.rendered,
                  date: media.date,
                  type: media.media_type,
                  mime_type: media.mime_type,
                  source_url: media.source_url
                }
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:upload_media] Error:', error);
        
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
    
    // Register update_media tool handler
    registerToolHandler('update_media', async (args) => {
      console.error('[Tool:update_media] Updating media:', args.media_id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { media_id, title, alt_text, caption, description } = args;
        
        // Build media data
        const mediaData = {};
        
        if (title) {
          mediaData.title = title;
        }
        
        if (alt_text) {
          mediaData.alt_text = alt_text;
        }
        
        if (caption) {
          mediaData.caption = caption;
        }
        
        if (description) {
          mediaData.description = description;
        }
        
        // Update media
        const media = await client.client.post(`/wp/v2/media/${media_id}`, mediaData);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                message: 'Media updated successfully',
                media: {
                  id: media.id,
                  title: media.title.rendered,
                  date: media.date,
                  modified: media.modified,
                  type: media.media_type,
                  mime_type: media.mime_type,
                  source_url: media.source_url,
                  alt_text: media.alt_text,
                  caption: media.caption?.rendered,
                  description: media.description?.rendered
                }
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:update_media] Error:', error);
        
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
    
    // Register delete_media tool handler
    registerToolHandler('delete_media', async (args) => {
      console.error('[Tool:delete_media] Deleting media:', args.media_id);
      
      try {
        // Get the site client
        const client = args.site_id
          ? siteManager.createClientForSite(args.site_id)
          : siteManager.createClientForActiveSite();
        
        const { media_id, force } = args;
        
        // Delete media
        const media = await client.client.delete(`/wp/v2/media/${media_id}`, { force });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                status: 'success',
                message: force
                  ? 'Media permanently deleted'
                  : 'Media moved to trash',
                media: {
                  id: media.id,
                  title: media.title.rendered,
                  type: media.media_type
                }
              }, null, 2)
            }
          ]
        };
      } catch (error) {
        console.error('[Tool:delete_media] Error:', error);
        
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
