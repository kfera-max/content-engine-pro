// Browser Console Test Script
// Copy and paste this into your browser console at http://localhost:5173 or http://192.168.0.202:5173

// Test 1: Check proxy server connectivity
async function testProxyConnection() {
    const host = window.location.hostname;
    const proxyUrl = `http://${host}:3001/api/health`;
    console.log('Testing proxy at:', proxyUrl);
    
    try {
        const response = await fetch(proxyUrl);
        const data = await response.json();
        console.log('✅ Proxy server response:', data);
        return true;
    } catch (error) {
        console.error('❌ Proxy server error:', error);
        return false;
    }
}

// Test 2: Get stored config
function getStoredConfig() {
    const config = localStorage.getItem('systemConfig');
    if (config) {
        const parsed = JSON.parse(config);
        console.log('📦 Stored config:', {
            hasApiKey: !!parsed.promptsNotionApiKey,
            hasDatabaseId: !!parsed.promptsNotionDatabaseId,
            apiKeyLength: parsed.promptsNotionApiKey?.length,
            databaseId: parsed.promptsNotionDatabaseId
        });
        return parsed;
    } else {
        console.log('❌ No config in localStorage');
        return null;
    }
}

// Test 3: Test Notion API via proxy
async function testNotionViaProxy() {
    const config = getStoredConfig();
    if (!config || !config.promptsNotionApiKey || !config.promptsNotionDatabaseId) {
        console.error('❌ Missing Notion credentials in config');
        return;
    }
    
    const host = window.location.hostname;
    const proxyUrl = `http://${host}:3001/api/notion/databases/${config.promptsNotionDatabaseId}/query`;
    
    console.log('🚀 Testing Notion API via proxy:', proxyUrl);
    
    try {
        const response = await fetch(proxyUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                apiKey: config.promptsNotionApiKey,
                filter: {}
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            console.log('✅ Notion API Success! Results:', data.results?.length || 0);
            return data;
        } else {
            console.error('❌ Notion API Error:', data);
            return null;
        }
    } catch (error) {
        console.error('❌ Network Error:', error);
        return null;
    }
}

// Run all tests
async function runAllTests() {
    console.log('=== Starting Notion Integration Tests ===');
    console.log('Current URL:', window.location.href);
    console.log('Host:', window.location.hostname);
    
    // Test 1
    console.log('\n1. Testing Proxy Connection...');
    const proxyOk = await testProxyConnection();
    
    // Test 2
    console.log('\n2. Checking Stored Configuration...');
    const config = getStoredConfig();
    
    // Test 3
    if (proxyOk && config) {
        console.log('\n3. Testing Notion API...');
        await testNotionViaProxy();
    }
    
    console.log('\n=== Tests Complete ===');
    console.log('If all tests pass, the Notion integration should work!');
    console.log('If not, check:');
    console.log('1. Is proxy server running? (npm run server)');
    console.log('2. Are Notion credentials configured in Settings?');
    console.log('3. Is the Notion database shared with your integration?');
}

// Run tests
runAllTests();