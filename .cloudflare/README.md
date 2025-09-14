# Cloudflare Pages Configuration

## Build Settings (IMPORTANT)

These settings must be configured in Cloudflare Dashboard:

### Required Settings
- **Root directory**: `` (leave empty for root)
- **Build command**: `npm ci && npm run build`
- **Build output directory**: `dist`
- **Node version**: `20.x`

### Functions Configuration
- **Functions directory**: `functions` (relative to root)
- **Compatibility flags**: `nodejs_compat`

## How to Update Settings

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Navigate to **Workers & Pages** → **content-engine-pro**
3. Click **Settings** → **Build & Deployments**
4. Update the following:
   - Root directory: `` (empty = root)
   - Build command: `npm ci && npm run build`
   - Build output directory: `dist`
5. Save and **Retry deployment**

## KV Namespace Bindings

Already configured:
- **ANALYTICS_KV**: `a97e487f71f34355a214bdf9a3913c79`

## Environment Variables

Required in Cloudflare Dashboard:
- `VITE_GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

## Troubleshooting

### "root directory not found" Error
This happens when Root directory setting doesn't match repository structure.
- If `package.json` is in root → Root directory should be empty
- If in subfolder (e.g., `apps/web`) → Set Root directory to that path

### Build Failures
1. Check Node version is set to 20.x
2. Verify all environment variables are set
3. Check build logs for specific errors