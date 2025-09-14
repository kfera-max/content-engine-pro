import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tailwind.css';
import App from './App';
import { analyticsService } from './services/analytics/googleAnalytics';
import { cloudflareAnalytics } from './services/analytics/cloudflareAnalytics';

console.log('Index.tsx loading...');

// Initialize Analytics
const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;
const CF_ANALYTICS_TOKEN = import.meta.env.VITE_CF_ANALYTICS_TOKEN;

if (GA_MEASUREMENT_ID) {
  analyticsService.initialize(GA_MEASUREMENT_ID);
}

if (CF_ANALYTICS_TOKEN) {
  cloudflareAnalytics.initializeWebAnalytics(CF_ANALYTICS_TOKEN);
  cloudflareAnalytics.trackWebVitals();

  // Track performance when page loads
  window.addEventListener('load', () => {
    cloudflareAnalytics.trackPerformance();
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('Root element not found!');
  throw new Error("Could not find root element to mount to");
}

console.log('Root element found, creating React root...');
const root = createRoot(rootElement);

console.log('Rendering App component...');
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

console.log('App rendering initiated');