#!/bin/bash

echo "🔧 Notion Integration Fix Script"
echo "================================"

# Check if proxy server is running
echo -n "Checking proxy server... "
if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
    echo "✅ Running"
else
    echo "❌ Not running"
    echo "Starting proxy server..."
    npm run server &
    sleep 3
fi

# Check if frontend is running
echo -n "Checking frontend server... "
if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ Running"
else
    echo "❌ Not running"
    echo "Starting frontend server..."
    npm run dev &
    sleep 5
fi

echo ""
echo "📋 Testing Instructions:"
echo "========================"
echo ""
echo "1. Open your browser to one of these URLs:"
echo "   - http://localhost:5173"
echo "   - http://192.168.0.202:5173"
echo ""
echo "2. Open browser console (F12)"
echo ""
echo "3. Copy and paste the contents of test-console.js"
echo ""
echo "4. If tests fail, check:"
echo "   - Settings > System Settings > Notion Configuration"
echo "   - Make sure you have API Key and Database ID"
echo "   - Make sure database is shared with integration in Notion"
echo ""
echo "5. For detailed debugging, open:"
echo "   - http://localhost:5173/test-notion-direct.html"
echo ""
echo "🎯 Quick Test Command:"
echo "Copy this to browser console:"
echo ""
cat << 'EOF'
// Quick test
(async () => {
    const host = window.location.hostname;
    const proxyHealth = await fetch(`http://${host}:3001/api/health`).then(r => r.json()).catch(e => ({error: e.message}));
    const config = JSON.parse(localStorage.getItem('systemConfig') || '{}');
    console.log('Proxy:', proxyHealth);
    console.log('Has API Key:', !!config.promptsNotionApiKey);
    console.log('Has DB ID:', !!config.promptsNotionDatabaseId);
    if (config.promptsNotionApiKey && config.promptsNotionDatabaseId) {
        const testResult = await fetch(`http://${host}:3001/api/notion/databases/${config.promptsNotionDatabaseId}/query`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({apiKey: config.promptsNotionApiKey})
        }).then(r => r.json()).catch(e => ({error: e.message}));
        console.log('Notion Test:', testResult);
    }
})();
EOF