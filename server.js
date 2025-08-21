const express = require('express');
const path = require('path');
const cors = require('cors');
const compression = require('compression');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(compression()); // Gzip compression
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS configuration (for development only)
if (process.env.NODE_ENV !== 'production') {
  app.use(cors());
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Routes
app.use('/api', require('./server/api'));

// Serve static files from dist directory
app.use(express.static(path.join(__dirname, 'dist'), {
  // Cache static assets in production
  maxAge: process.env.NODE_ENV === 'production' ? '1y' : 0,
  etag: true,
  lastModified: true,
  // Security headers
  setHeaders: (res, filepath) => {
    if (filepath.endsWith('.html')) {
      // Don't cache HTML files
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
    // Security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
  }
}));

// SPA fallback - must be last
// This catches all routes not handled above and serves the React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   Content Engine Pro - Unified Server                ║
║                                                       ║
║   Environment: ${(process.env.NODE_ENV || 'development').padEnd(38)} ║
║   Port: ${String(PORT).padEnd(46)} ║
║   URL: http://localhost:${String(PORT).padEnd(30)} ║
║                                                       ║
║   API: http://localhost:${String(PORT).padEnd(30)}/api ║
║   Health: http://localhost:${String(PORT).padEnd(27)}/health ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});