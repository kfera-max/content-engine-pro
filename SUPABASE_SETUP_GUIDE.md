# Supabase Setup Guide for Production

## Prerequisites
- Supabase account (https://supabase.com)
- Node.js 18+ installed
- Git repository access

## Step 1: Create Supabase Project

1. Go to https://app.supabase.com
2. Click "New Project"
3. Fill in:
   - Project name: `content-engine-pro`
   - Database Password: (save this securely)
   - Region: Choose closest to your users
4. Click "Create new project"

## Step 2: Configure Database Schema

1. In Supabase Dashboard, go to **SQL Editor**
2. Open `/supabase/schema.sql` from this repository
3. Copy entire contents
4. Paste into SQL Editor
5. Click **Run** to execute
6. Verify tables created in **Table Editor**

## Step 3: Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Get your Supabase credentials:
   - Go to **Settings** → **API** in Supabase Dashboard
   - Copy **Project URL** → `VITE_SUPABASE_URL`
   - Copy **anon public** key → `VITE_SUPABASE_ANON_KEY`
   - Copy **service_role** key → `VITE_SUPABASE_SERVICE_KEY` (keep secure!)

3. Update `.env`:
   ```env
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   VITE_SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```

## Step 4: Enable Authentication

1. In Supabase Dashboard, go to **Authentication** → **Providers**
2. Enable **Email** provider
3. Configure email settings:
   - Enable email confirmations (optional for development)
   - Set redirect URLs:
     ```
     http://localhost:3200/*
     https://your-production-domain.com/*
     ```

## Step 5: Configure Storage (Optional)

1. Go to **Storage** → **Policies**
2. Create bucket `content-assets`
3. Add policy for authenticated users:
   ```sql
   CREATE POLICY "Users can upload own assets" ON storage.objects
   FOR INSERT WITH CHECK (auth.uid()::text = (storage.foldername(name))[1]);
   ```

## Step 6: Test Connection

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run development server:
   ```bash
   npm run dev
   ```

3. Test connection:
   ```bash
   npm run test:supabase
   ```

## Step 7: Data Migration

For existing users with localStorage data:

1. Login with existing credentials (mock auth)
2. System will detect localStorage data
3. Follow migration prompts
4. Data will be transferred to Supabase
5. Logout and login again to use Supabase auth

## Step 8: Production Deployment

### Vercel
1. Add environment variables in Vercel Dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - Do NOT add service key to frontend

### Cloudflare Workers
1. Set secrets:
   ```bash
   wrangler secret put SUPABASE_URL
   wrangler secret put SUPABASE_ANON_KEY
   wrangler secret put SUPABASE_SERVICE_KEY
   ```

## Security Checklist

- [ ] Never commit `.env` file
- [ ] Service key only on backend
- [ ] Enable RLS on all tables
- [ ] Configure CORS for production domain
- [ ] Enable 2FA on Supabase account
- [ ] Regular database backups
- [ ] Monitor API usage

## Troubleshooting

### Connection Failed
- Check environment variables
- Verify Supabase project is active
- Check network/firewall settings

### Authentication Issues
- Verify email provider enabled
- Check redirect URLs configured
- Clear browser localStorage

### Migration Failed
- Check browser console for errors
- Ensure user is logged in
- Manually backup localStorage data first

### Performance Issues
- Enable connection pooling
- Implement caching strategy
- Use database indexes

## Support

- Supabase Docs: https://supabase.com/docs
- Project Issues: https://github.com/your-repo/issues
- Discord: https://discord.gg/your-discord