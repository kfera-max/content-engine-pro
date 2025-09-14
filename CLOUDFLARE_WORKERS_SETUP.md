# Cloudflare Workers Deployment Guide

## 🚀 Migration from Pages to Workers

This project has been migrated from Cloudflare Pages to Cloudflare Workers for better control and performance.

## Configuration Files

### wrangler.json
- Main configuration for Workers deployment
- Defines KV namespaces, assets directory, and environment variables
- Located at project root

### worker.ts
- Entry point for the Worker
- Handles routing for both API and static assets
- Located at `functions/worker.ts`

## Deployment Commands

```bash
# Local development with Workers
npm run dev:worker

# Deploy to production
npm run deploy

# Deploy preview version
npm run deploy:preview

# View live logs
npm run logs
```

## Cloudflare Dashboard Settings

### Workers & Pages → Settings → Builds

**Build Configuration:**
- **Root directory**: `` (leave empty - NOT "dist")
- **Build command**: `npm ci && npm run build`
- **Deploy command**: `npx wrangler deploy --assets ./dist`
- **Node version**: `20.x`

⚠️ **IMPORTANT**: Root directory should be empty or point to source code location, NOT the build output directory!

### Environment Variables

Set these in the Workers dashboard:
- `VITE_GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

### KV Namespace Bindings

Already configured in wrangler.json:
- **ANALYTICS_KV**: `a97e487f71f34355a214bdf9a3913c79`

## Troubleshooting

### "Root directory not found" Error
- This happens when Root directory is set to `dist` instead of empty
- Root directory = where build runs (source code location)
- Build output directory = where built files go (`dist`)

### Build Failures
1. Check Node version is 20.x
2. Verify all environment variables are set
3. Check wrangler.json is valid JSON
4. Ensure functions/worker.ts exists

### KV Not Working
- Verify KV namespace is bound in wrangler.json
- Check KV binding name matches code usage
- Ensure KV namespace ID is correct

## Local Development

```bash
# Build the frontend
npm run build

# Start Workers dev server
npm run dev:worker

# Access at http://localhost:8787
```

## Production Deployment

```bash
# Deploy to production
npm run deploy

# Check deployment status
wrangler deployments list

# View live logs
npm run logs
```

## Scheduled Jobs (Cron)

Cron jobs are defined in worker.ts:
- Every minute: automation
- Every 5 minutes: mv-refresh
- Every hour: hourly
- Daily at 2 AM: daily
- Weekly Monday 2 AM: archive-old

## Architecture

```
Frontend (React/Vite) → dist/
                         ↓
Worker (functions/worker.ts) → Serves static assets + API
                                         ↓
                                KV Storage + Supabase
```

## Migration Checklist

- [x] Create wrangler.json configuration
- [x] Create worker.ts entry point
- [x] Update package.json scripts
- [x] Fix GitHub Actions
- [ ] Update Cloudflare dashboard settings
- [ ] Test deployment
- [ ] Verify KV bindings work
- [ ] Test scheduled jobs