# 🚀 Content Engine Pro - Deployment Guide

Complete guide for deploying Content Engine Pro to production.

## 📋 Pre-Deployment Checklist

### 1. Environment Setup
- [ ] All required environment variables configured
- [ ] API keys obtained and validated
- [ ] Database schema deployed
- [ ] Cloudflare Pages project created

### 2. Testing
- [ ] Run integration tests: `npm run test:api`
- [ ] Validate build process: `npm run build`
- [ ] Check TypeScript: `npm run type-check`
- [ ] Verify Tailwind v3: `npm run verify:tailwind`

### 3. Security
- [ ] API keys stored in GitHub Secrets
- [ ] Database RLS policies enabled
- [ ] CORS policies configured
- [ ] Rate limiting implemented

## 🔐 Required Environment Variables

### GitHub Secrets (Required)
```yaml
# Database
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_key

# AI Services
VITE_GEMINI_API_KEY=your_gemini_key

# Deployment
CLOUDFLARE_API_TOKEN=your_cloudflare_token
CLOUDFLARE_ACCOUNT_ID=2b0eaaddfd905551367dfdecbbfbd2b4
```

### GitHub Secrets (Optional - External APIs)
```yaml
# Social Media APIs
VITE_YOUTUBE_API_KEY=your_youtube_key
VITE_TWITTER_BEARER_TOKEN=your_twitter_token
VITE_INSTAGRAM_ACCESS_TOKEN=your_instagram_token
VITE_LINKEDIN_ACCESS_TOKEN=your_linkedin_token

# WordPress
VITE_WORDPRESS_URL=your_wordpress_site
VITE_WORDPRESS_USERNAME=your_wp_username
VITE_WORDPRESS_APP_PASSWORD=your_wp_password

# Analytics
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
VITE_CF_ANALYTICS_TOKEN=your_analytics_token
```

## 🗄️ Database Deployment

### 1. Run Supabase Migrations
```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-id

# Run all migrations
supabase db push

# Or run individual migrations
supabase db push --include-schemas public
```

### 2. Verify Schema
```sql
-- Check if all tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public';

-- Should include:
-- content, users_data, teams, team_members,
-- team_invitations, team_activities, documents,
-- document_versions, api_keys, api_key_usage
```

### 3. Enable RLS Policies
All tables should have Row Level Security enabled. Verify:
```sql
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND rowsecurity = true;
```

## ☁️ Cloudflare Pages Deployment

### 1. Manual Deployment
```bash
# Build the project
npm run build

# Deploy to Cloudflare Pages
wrangler pages deploy dist --project-name content-engine-pro

# Or use npm script
npm run deploy
```

### 2. Automatic Deployment (GitHub Actions)
The GitHub Actions workflow is configured to deploy automatically on push to `main`.

**Setup Steps:**
1. Add all required secrets to GitHub repository settings
2. Push code to `main` branch
3. GitHub Actions will automatically build and deploy

**Workflow Status:**
- ✅ Build and test on pull requests
- ✅ Deploy to production on main branch
- ✅ Environment variable injection
- ✅ Multi-stage build process

### 3. Custom Domain (Optional)
```bash
# Add custom domain
wrangler pages project create content-engine-pro --domain yourdomain.com

# Configure DNS
# Add CNAME record: www -> content-engine-pro.pages.dev
```

## 🔧 Production Configuration

### 1. Performance Optimization
```javascript
// vite.config.ts - Production settings
export default defineConfig({
  plugins: [react()],
  build: {
    minify: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          charts: ['recharts'],
          external: ['@googleapis/youtube', 'twitter-api-v2']
        }
      }
    }
  }
});
```

### 2. Security Headers
Configure in Cloudflare Pages:
```yaml
# _headers file
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  X-XSS-Protection: 1; mode=block
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
```

### 3. Caching Strategy
```yaml
# _redirects file
/api/*  /api/:splat  200
/docs/* /docs/:splat 200

# Cache static assets
/*.js  Cache-Control: public, max-age=31536000, immutable
/*.css Cache-Control: public, max-age=31536000, immutable
/*.png Cache-Control: public, max-age=2592000
```

## 📊 Monitoring & Analytics

### 1. Error Tracking
- Cloudflare Analytics automatically enabled
- Console errors logged to Cloudflare Logs
- Performance metrics tracked

### 2. API Monitoring
- API usage tracked in `api_key_usage` table
- Rate limiting per API key
- Error rates and response times logged

### 3. Health Checks
```bash
# Test API endpoints
curl -H "X-API-Key: your_key" https://content-engine-pro.pages.dev/api/v1/content

# Check build status
curl https://content-engine-pro.pages.dev/health
```

## 🔄 CI/CD Pipeline

### GitHub Actions Workflow
```yaml
# .github/workflows/deploy.yml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:    # Run tests and validation
  deploy:  # Deploy to production (main branch only)
```

**Pipeline Steps:**
1. **Test Stage:**
   - Install dependencies
   - Run linter (if configured)
   - Type checking
   - Integration tests
   - Build verification

2. **Deploy Stage:**
   - Build production assets
   - Deploy to Cloudflare Pages
   - Update deployment status

### Deployment Triggers
- ✅ Automatic on push to `main`
- ✅ Preview on pull requests
- ✅ Manual deployment via GitHub Actions
- ✅ Rollback capability via Cloudflare dashboard

## 🚨 Troubleshooting

### Common Issues

#### Build Failures
```bash
# Check build locally
npm run build

# Common fixes:
npm ci                    # Clean install
npm audit fix            # Fix vulnerabilities
npm run verify:tailwind  # Check Tailwind v3
```

#### Environment Variable Issues
```bash
# Test environment variables
node -e "console.log(process.env.VITE_SUPABASE_URL)"

# Verify in GitHub Secrets:
# Settings > Secrets and variables > Actions
```

#### Database Connection Issues
```bash
# Test database connection
npm run test:api

# Check Supabase status
supabase status
```

#### API Integration Issues
```bash
# Validate all APIs
npm run test:api

# Check individual API keys in dashboard
```

### Log Analysis
```bash
# View Cloudflare logs
wrangler tail

# View GitHub Actions logs
# Go to Actions tab in GitHub repository
```

## 📈 Post-Deployment Verification

### 1. Functional Tests
- [ ] User registration/login works
- [ ] Content creation/editing works
- [ ] External API integrations work
- [ ] Team collaboration features work
- [ ] Analytics dashboard loads
- [ ] API endpoints respond correctly

### 2. Performance Tests
- [ ] Page load times < 3s on 3G
- [ ] Core Web Vitals meet standards
- [ ] API response times < 500ms
- [ ] Bundle size within limits

### 3. Security Tests
- [ ] Authentication required for protected routes
- [ ] RLS policies prevent unauthorized access
- [ ] API rate limiting works
- [ ] HTTPS redirect enabled

## 🎯 Success Metrics

### Technical Metrics
- Build success rate: >99%
- Deployment time: <5 minutes
- API uptime: >99.9%
- Page load speed: <3s (3G)

### Business Metrics
- User engagement with new features
- API usage growth
- Error rates <0.1%
- Customer satisfaction

## 📞 Support

### Emergency Contacts
- **Critical Issues**: Deploy rollback via Cloudflare dashboard
- **Database Issues**: Supabase dashboard monitoring
- **API Issues**: Individual service status pages

### Documentation
- [Cloudflare Pages Docs](https://developers.cloudflare.com/pages/)
- [Supabase Docs](https://supabase.com/docs)
- [GitHub Actions Docs](https://docs.github.com/en/actions)

---

**🎉 Congratulations! Your Content Engine Pro is now production-ready!**

For ongoing maintenance and updates, refer to the [MAINTENANCE.md](./MAINTENANCE.md) guide.