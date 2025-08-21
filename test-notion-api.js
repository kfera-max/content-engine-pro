// Test Notion API through proxy server
const fetch = require('node-fetch');

async function testNotionProxy() {
    const PROXY_URL = 'http://localhost:3001';
    
    // Test API key and database ID (you need to provide these)
    const TEST_API_KEY = 'your_notion_api_key';
    const TEST_DATABASE_ID = 'your_database_id';
    
    console.log('Testing Notion API through proxy server...\n');
    
    // Test 1: Query database
    console.log('1. Testing database query...');
    try {
        const response = await fetch(`${PROXY_URL}/api/notion/databases/${TEST_DATABASE_ID}/query`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                apiKey: TEST_API_KEY,
                filter: {}
            }),
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Database query successful:', data.results?.length || 0, 'results');
        } else {
            const error = await response.json();
            console.log('❌ Database query failed:', error.error);
        }
    } catch (error) {
        console.log('❌ Network error:', error.message);
    }
    
    // Test 2: Create/Update page
    console.log('\n2. Testing findOrCreateByTitle...');
    try {
        const response = await fetch(`${PROXY_URL}/api/notion/findOrCreateByTitle`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                apiKey: TEST_API_KEY,
                databaseId: TEST_DATABASE_ID,
                title: 'Test Prompt',
                properties: {
                    Description: { rich_text: [{ text: { content: 'Test description' } }] },
                    PromptText: { rich_text: [{ text: { content: 'Test prompt text' } }] },
                    Category: { select: { name: 'BLOG' } },
                },
                titlePropertyName: 'Name'
            }),
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ FindOrCreate successful:', data.id);
        } else {
            const error = await response.json();
            console.log('❌ FindOrCreate failed:', error.error);
        }
    } catch (error) {
        console.log('❌ Network error:', error.message);
    }
}

// Run test
testNotionProxy().catch(console.error);