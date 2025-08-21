# Troubleshooting Guide - Notion API Integration

## Common Issues and Solutions

### 1. "Failed to save to Notion: Failed to fetch" Error

#### Cause
This error occurs when the browser cannot connect to the Notion API directly due to CORS (Cross-Origin Resource Sharing) restrictions.

#### Solution
The application uses a proxy server to bypass CORS. Ensure the proxy server is running:

```bash
# Start both servers together (recommended)
npm run dev:all

# Or run separately
npm run server  # Terminal 1 - Proxy server (port 3001)
npm run dev     # Terminal 2 - Frontend (port 5173)
```

### 2. "Sync failed: Failed to fetch" Error

#### Possible Causes & Solutions

1. **Proxy server not running**
   - Check if proxy is running: `ps aux | grep "node.*server"`
   - Start proxy: `npm run server`

2. **Incorrect Notion API credentials**
   - Go to Settings > System Settings
   - Verify your Notion API Key
   - Verify your Database ID
   - Test connection using the debug tool (see below)

3. **Network connectivity issues**
   - Check if you can access: `http://localhost:3001/api/health`
   - Should return: `{"status":"ok","message":"Proxy server is running"}`

4. **CORS issues when accessing from different IP**
   - If accessing from `http://192.168.0.202:5173` instead of `localhost`
   - The proxy automatically adjusts to your host

### 3. Debug Tools

#### Test Notion API Connection
Open `/debug-notion.html` in your browser to:
- Test direct API calls (will show CORS error)
- Test proxy API calls (should work)
- Check localStorage values
- View detailed error messages

#### Check Server Status
```bash
# Check if proxy server is running
curl http://localhost:3001/api/health

# Check if frontend is running
curl http://localhost:5173
```

#### Manual API Test
```bash
# Test Notion API through proxy
curl -X POST http://localhost:3001/api/notion/databases/YOUR_DB_ID/query \
  -H "Content-Type: application/json" \
  -d '{"apiKey":"YOUR_API_KEY"}'
```

### 4. Getting Notion Credentials

1. **Get Notion API Key:**
   - Go to https://www.notion.so/my-integrations
   - Create a new integration
   - Copy the "Internal Integration Token"

2. **Get Database ID:**
   - Open your Notion database in browser
   - The URL will be: `https://www.notion.so/YOUR_WORKSPACE/xxxxxxxxxxxxx?v=yyy`
   - The database ID is the `xxxxxxxxxxxxx` part (32 characters)

3. **Share Database with Integration:**
   - Open your Notion database
   - Click "Share" in top-right
   - Invite your integration
   - Grant it full access

### 5. Auto-Save Not Working

The auto-save feature requires:
1. Proxy server running
2. Valid Notion credentials configured
3. Being in "Edit" mode for an existing prompt

Auto-save triggers 2 seconds after you stop typing.

### 6. Environment Variables

Create a `.env` file with:
```env
VITE_GEMINI_API_KEY=your_gemini_api_key
PROXY_PORT=3001  # Optional, defaults to 3001
```

### 7. Ports Used

- **3001**: Proxy server (handles Notion & WordPress APIs)
- **5173**: Vite development server (frontend)
- **8080**: Debug tools server (optional)

### 8. Quick Checklist

- [ ] Proxy server running (`npm run server`)
- [ ] Frontend server running (`npm run dev`)
- [ ] Notion API key configured in Settings
- [ ] Database ID configured in Settings
- [ ] Database shared with integration in Notion
- [ ] Accessing via correct URL (localhost or IP)

## Need More Help?

1. Check browser console for detailed errors (F12)
2. Check proxy server logs in terminal
3. Use the debug tool at `/debug-notion.html`
4. Verify all servers are running: `npm run dev:all`