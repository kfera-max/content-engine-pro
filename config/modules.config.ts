// Module Configuration and Registry

import { Module } from '../types/modules';

export const MODULES_REGISTRY: Record<string, Module> = {
  contentEngine: {
    id: 'content-engine',
    key: 'contentEngine',
    name: 'Content Engine',
    description: 'AI-powered content generation and optimization',
    version: '1.0.0',
    category: 'content',
    icon: '📝',
    requiredPermissions: ['content:write', 'ai:generate'],
  },
  aiConsultant: {
    id: 'ai-consultant',
    key: 'aiConsultant',
    name: 'AI Business Consultant',
    description: 'Strategic business consulting with document analysis',
    version: '1.0.0',
    category: 'ai',
    icon: '🤖',
    dependencies: ['contentEngine'],
    requiredPermissions: ['documents:read', 'ai:analyze'],
  },
  youtubeAnalyzer: {
    id: 'youtube-analyzer',
    key: 'youtubeAnalyzer',
    name: 'YouTube Analyzer',
    description: 'YouTube content analysis and optimization',
    version: '1.0.0',
    category: 'analytics',
    icon: '📺',
    requiredPermissions: ['youtube:api', 'analytics:read'],
  },
  viralShorts: {
    id: 'viral-shorts',
    key: 'viralShorts',
    name: 'Viral Shorts Generator',
    description: 'Create viral short-form content',
    version: '1.0.0',
    category: 'social',
    icon: '🎬',
    dependencies: ['contentEngine'],
    requiredPermissions: ['content:write', 'media:generate'],
  },
};

// Default module states for new tenants
export const DEFAULT_MODULE_STATES = {
  contentEngine: { enabled: true, visible: true },
  aiConsultant: { enabled: true, visible: true },
  youtubeAnalyzer: { enabled: false, visible: true },
  viralShorts: { enabled: false, visible: true },
};

// Module feature flags
export const MODULE_FEATURES = {
  contentEngine: [
    'realtime-generation',
    'trend-analysis',
    'multi-language',
    'bulk-generation',
  ],
  aiConsultant: [
    'document-upload',
    'file-analysis',
    'strategy-generation',
    'competitive-analysis',
  ],
  youtubeAnalyzer: [
    'channel-insights',
    'competitor-tracking',
    'performance-metrics',
    'seo-optimization',
  ],
  viralShorts: [
    'auto-editing',
    'trend-matching',
    'music-selection',
    'cross-platform',
  ],
};