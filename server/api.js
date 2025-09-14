const express = require('express');
const router = express.Router();

// Module management routes
router.use('/', require('./routes/modules'));

// Example: Protected route using requireModule middleware
const { requireModule } = require('./middleware/requireModule');

// Content Engine API (protected by module access)
router.post('/content/generate',
  requireModule('contentEngine'),
  (req, res) => {
    // Module is enabled, proceed with content generation
    res.json({
      message: 'Content generation endpoint',
      moduleConfig: req.moduleConfig
    });
  }
);

// AI Consultant API (protected by module access)
router.post('/consultant/analyze',
  requireModule('aiConsultant'),
  (req, res) => {
    res.json({
      message: 'AI Consultant analysis endpoint',
      moduleConfig: req.moduleConfig
    });
  }
);

// YouTube Analyzer API (protected by module access)
router.post('/youtube/analyze',
  requireModule('youtubeAnalyzer'),
  (req, res) => {
    res.json({
      message: 'YouTube analysis endpoint',
      moduleConfig: req.moduleConfig
    });
  }
);

// Viral Shorts API (protected by module access)
router.post('/shorts/generate',
  requireModule('viralShorts'),
  (req, res) => {
    res.json({
      message: 'Viral shorts generation endpoint',
      moduleConfig: req.moduleConfig
    });
  }
);

module.exports = router;