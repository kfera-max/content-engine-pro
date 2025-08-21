import { Plugin } from 'vite';

/**
 * Custom Vite plugin to ensure proper MIME types for all file types
 */
export function mimeTypePlugin(): Plugin {
  return {
    name: 'mime-type-plugin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        // Get the URL path
        const url = req.url || '';
        
        // Set proper MIME types based on file extensions
        if (url.endsWith('.js') || url.endsWith('.mjs')) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        } else if (url.endsWith('.ts') || url.endsWith('.tsx')) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        } else if (url.endsWith('.jsx')) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        } else if (url.endsWith('.css')) {
          res.setHeader('Content-Type', 'text/css; charset=utf-8');
        } else if (url.endsWith('.json')) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
        } else if (url.endsWith('.html')) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
        } else if (url.endsWith('.svg')) {
          res.setHeader('Content-Type', 'image/svg+xml');
        } else if (url.endsWith('.png')) {
          res.setHeader('Content-Type', 'image/png');
        } else if (url.endsWith('.jpg') || url.endsWith('.jpeg')) {
          res.setHeader('Content-Type', 'image/jpeg');
        } else if (url.endsWith('.gif')) {
          res.setHeader('Content-Type', 'image/gif');
        } else if (url.endsWith('.woff')) {
          res.setHeader('Content-Type', 'font/woff');
        } else if (url.endsWith('.woff2')) {
          res.setHeader('Content-Type', 'font/woff2');
        } else if (url.endsWith('.ttf')) {
          res.setHeader('Content-Type', 'font/ttf');
        } else if (url.endsWith('.otf')) {
          res.setHeader('Content-Type', 'font/otf');
        }
        
        // Add CORS headers for all requests
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        
        next();
      });
    }
  };
}