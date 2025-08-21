# Content Engine Pro

🚀 AI-powered content creation platform with auto-deployment to cloud.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy)

## Run Locally

**Prerequisites:**  Node.js

### Quick Start (Recommended)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set environment variables in `.env.local`:
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   PROXY_PORT=3001  # Proxy server port (default: 3001)
   ```

3. Run both proxy and development servers:
   ```bash
   npm run dev:all
   ```

   This will start:
   - Proxy server on http://localhost:3001 (for Notion & WordPress APIs)
   - Frontend dev server on http://localhost:5173

### Manual Start (Alternative)

If you prefer to run servers separately:

```bash
# Terminal 1: Start proxy server
npm run server

# Terminal 2: Start frontend dev server  
npm run dev
```

> **Important**: The proxy server MUST be running to use Notion API and WordPress API features.
> The proxy server handles CORS issues and acts as a bridge to external APIs.
