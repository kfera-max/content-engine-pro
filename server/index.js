import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || process.env.PROXY_PORT || 3200);

// Resolve __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// CORS 설정 - 프론트엔드 도메인 허용
app.use(cors({
  origin: function(origin, callback) {
    // 개발 환경에서는 모든 origin 허용
    const allowedOrigins = [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://192.168.0.202:5173',
      'http://192.168.0.202',  // Vite가 포트 없이 서비스하는 경우
      'http://localhost:8080',
      'http://127.0.0.1:8080',
      'http://localhost',
      'http://127.0.0.1'
    ];
    
    // origin이 없거나 (curl 등) 허용된 origin인 경우
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log(`[CORS] Blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());

// WordPress API 프록시 엔드포인트
app.post('/api/wordpress/publish', async (req, res) => {
  try {
    const { content, account } = req.body;
    
    // WordPress API URL 구성
    const apiUrl = `${account.websiteUrl.replace(/\/$/, '')}/wp-json/wp/v2/posts`;
    const credentials = Buffer.from(`${account.username}:${account.appPassword}`).toString('base64');
    
    console.log(`[Proxy] Publishing to WordPress: ${apiUrl}`);
    console.log(`[Proxy] Using username: ${account.username}`);
    
    // WordPress API 호출
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${credentials}`,
      },
      body: JSON.stringify({
        title: content.wpPostTitle,
        content: content.wpContentHTML,
        status: 'publish',
        slug: content.wpSlug,
        excerpt: content.wpExcerpt,
      }),
    });

    if (!response.ok) {
      let errorMessage = `Status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.code || 'Failed to publish';
        console.error(`[Proxy] WordPress API Error: ${errorMessage}`);
      } catch (e) {
        errorMessage = response.statusText;
      }
      
      return res.status(response.status).json({ 
        error: errorMessage,
        details: `WordPress API returned ${response.status}`
      });
    }

    const responseData = await response.json();
    console.log(`[Proxy] Successfully published to WordPress: ${responseData.link}`);
    
    res.json({ 
      success: true, 
      url: responseData.link,
      postId: responseData.id
    });
  } catch (error) {
    console.error('[Proxy] Error:', error);
    res.status(500).json({ 
      error: 'Proxy server error',
      details: error.message 
    });
  }
});

// WordPress 연결 테스트 엔드포인트
app.post('/api/wordpress/test', async (req, res) => {
  try {
    const { account } = req.body;
    
    const apiUrl = `${account.websiteUrl.replace(/\/$/, '')}/wp-json/wp/v2/users/me`;
    const credentials = Buffer.from(`${account.username}:${account.appPassword}`).toString('base64');
    
    console.log(`[Proxy] Testing WordPress connection: ${apiUrl}`);
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${credentials}`,
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ 
        error: 'Authentication failed',
        details: `WordPress API returned ${response.status}`
      });
    }

    const userData = await response.json();
    console.log(`[Proxy] WordPress connection successful for user: ${userData.name}`);
    
    res.json({ 
      success: true, 
      user: userData.name,
      message: 'WordPress connection successful'
    });
  } catch (error) {
    console.error('[Proxy] Test error:', error);
    res.status(500).json({ 
      error: 'Connection test failed',
      details: error.message 
    });
  }
});

// Notion API 프록시 엔드포인트
const NOTION_API_BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

// Notion test connection endpoint
app.post('/api/notion/test', async (req, res) => {
  const { apiKey, databaseId } = req.body;

  if (!apiKey || !databaseId) {
    return res.status(400).json({ 
      success: false, 
      error: 'Missing API key or Database ID' 
    });
  }

  try {
    const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const database = await response.json();
      return res.json({ 
        success: true, 
        title: database.title?.[0]?.plain_text || 'Untitled Database'
      });
    } else if (response.status === 401) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid API key. Please check your credentials.' 
      });
    } else if (response.status === 404) {
      return res.status(404).json({ 
        success: false, 
        error: 'Database not found. Please check the Database ID.' 
      });
    } else {
      const errorData = await response.json();
      return res.status(response.status).json({ 
        success: false, 
        error: errorData.message || 'Failed to connect to Notion' 
      });
    }
  } catch (error) {
    console.error('Notion test error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Connection failed. Please check your network.' 
    });
  }
});

// Notion Backup endpoint
app.post('/api/notion/backup', async (req, res) => {
  try {
    const { apiKey, databaseId, backupData } = req.body;

    if (!apiKey || !databaseId || !backupData) {
      return res.status(400).json({ 
        error: 'Missing required parameters' 
      });
    }

    const headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Notion-Version': NOTION_VERSION
    };

    // Create backup page with all data
    const pageData = {
      parent: { database_id: databaseId },
      properties: {
        Name: {
          title: [
            {
              text: {
                content: `Supabase Backup - ${new Date().toLocaleString()}`
              }
            }
          ]
        }
      },
      children: [
        {
          object: 'block',
          type: 'heading_2',
          heading_2: {
            rich_text: [{ text: { content: 'Backup Summary' } }]
          }
        },
        {
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [{ 
              text: { 
                content: `Total prompts: ${backupData.prompts?.length || 0}\nWordPress accounts: ${backupData.wpAccounts?.length || 0}\nSchedules: ${backupData.schedules?.length || 0}`
              } 
            }]
          }
        },
        {
          object: 'block',
          type: 'heading_2',
          heading_2: {
            rich_text: [{ text: { content: 'Prompts' } }]
          }
        }
      ]
    };

    // Add prompts data in chunks
    if (backupData.prompts && backupData.prompts.length > 0) {
      backupData.prompts.forEach((prompt, index) => {
        if (index < 10) { // Limit to first 10 prompts to avoid size limits
          pageData.children.push({
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [{ 
                text: { 
                  content: `${prompt.name}: ${prompt.description?.substring(0, 100)}...`
                } 
              }]
            }
          });
        }
      });
    }

    // Add backup data as JSON code block
    pageData.children.push({
      object: 'block',
      type: 'heading_2',
      heading_2: {
        rich_text: [{ text: { content: 'Full Backup Data (JSON)' } }]
      }
    });

    const backupJson = JSON.stringify(backupData, null, 2);
    const chunks = backupJson.match(/.{1,2000}/g) || []; // Split into 2000 char chunks
    
    chunks.slice(0, 3).forEach((chunk, index) => { // Only first 3 chunks due to Notion limits
      pageData.children.push({
        object: 'block',
        type: 'code',
        code: {
          caption: [],
          rich_text: [{
            text: {
              content: chunk
            }
          }],
          language: 'json'
        }
      });
    });

    console.log(`[Proxy] Creating backup in Notion...`);
    const response = await fetch(`${NOTION_API_BASE_URL}/pages`, {
      method: 'POST',
      headers,
      body: JSON.stringify(pageData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Notion backup error:', errorText);
      return res.status(response.status).json({ 
        error: 'Failed to create backup in Notion',
        details: errorText 
      });
    }

    const result = await response.json();
    console.log(`[Proxy] Backup created successfully: ${result.id}`);
    
    res.json({ 
      success: true, 
      pageId: result.id,
      url: result.url 
    });
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Notion 데이터베이스 쿼리
app.post('/api/notion/databases/:databaseId/query', async (req, res) => {
  try {
    const { databaseId } = req.params;
    const { apiKey, filter } = req.body;
    
    console.log(`[Proxy] Database query request received`);
    console.log(`[Proxy] Database ID: ${databaseId}`);
    console.log(`[Proxy] Has API Key: ${!!apiKey}`);
    console.log(`[Proxy] Request origin: ${req.headers.origin || 'Unknown'}`);
    
    if (!apiKey) {
      console.log(`[Proxy] ERROR: No API key provided`);
      return res.status(400).json({ error: 'API key is required' });
    }
    
    console.log(`[Proxy] Sending request to Notion API...`);
    
    const response = await fetch(`${NOTION_API_BASE_URL}/databases/${databaseId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION,
      },
      body: JSON.stringify(filter ? { filter } : {}),
    });
    
    if (!response.ok) {
      let errorMessage = `Notion API Error (${response.status})`;
      try {
        const errorData = await response.json();
        errorMessage += `: ${errorData.message || errorData.code || 'Unknown error'}`;
      } catch (e) {
        errorMessage += ': Failed to parse error response';
      }
      return res.status(response.status).json({ error: errorMessage });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('[Proxy] Notion query error:', error);
    res.status(500).json({ 
      error: 'Proxy server error',
      details: error.message 
    });
  }
});

// Notion 페이지 생성
app.post('/api/notion/pages', async (req, res) => {
  try {
    const { apiKey, databaseId, properties } = req.body;
    
    if (!apiKey || !databaseId) {
      return res.status(400).json({ error: 'API key and database ID are required' });
    }
    
    console.log(`[Proxy] Creating Notion page in database: ${databaseId}`);
    
    const response = await fetch(`${NOTION_API_BASE_URL}/pages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION,
      },
      body: JSON.stringify({
        parent: { database_id: databaseId },
        properties,
      }),
    });
    
    if (!response.ok) {
      let errorMessage = `Notion API Error (${response.status})`;
      try {
        const errorData = await response.json();
        errorMessage += `: ${errorData.message || errorData.code || 'Unknown error'}`;
      } catch (e) {
        errorMessage += ': Failed to parse error response';
      }
      return res.status(response.status).json({ error: errorMessage });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('[Proxy] Notion create error:', error);
    res.status(500).json({ 
      error: 'Proxy server error',
      details: error.message 
    });
  }
});

// Notion 페이지 업데이트
app.patch('/api/notion/pages/:pageId', async (req, res) => {
  try {
    const { pageId } = req.params;
    const { apiKey, properties } = req.body;
    
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }
    
    console.log(`[Proxy] Updating Notion page: ${pageId}`);
    
    const response = await fetch(`${NOTION_API_BASE_URL}/pages/${pageId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION,
      },
      body: JSON.stringify({ properties }),
    });
    
    if (!response.ok) {
      let errorMessage = `Notion API Error (${response.status})`;
      try {
        const errorData = await response.json();
        errorMessage += `: ${errorData.message || errorData.code || 'Unknown error'}`;
      } catch (e) {
        errorMessage += ': Failed to parse error response';
      }
      return res.status(response.status).json({ error: errorMessage });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('[Proxy] Notion update error:', error);
    res.status(500).json({ 
      error: 'Proxy server error',
      details: error.message 
    });
  }
});

// Notion 데이터베이스 정보 가져오기
app.get('/api/notion/databases/:databaseId', async (req, res) => {
  try {
    const { databaseId } = req.params;
    const { apiKey } = req.query;
    
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }
    
    console.log(`[Proxy] Getting database info: ${databaseId}`);
    
    const response = await fetch(`${NOTION_API_BASE_URL}/databases/${databaseId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Notion-Version': NOTION_VERSION,
      },
    });
    
    if (!response.ok) {
      let errorMessage = `Notion API Error (${response.status})`;
      try {
        const errorData = await response.json();
        errorMessage += `: ${errorData.message || errorData.code || 'Unknown error'}`;
      } catch (e) {
        errorMessage += ': Failed to parse error response';
      }
      return res.status(response.status).json({ error: errorMessage });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('[Proxy] Get database error:', error);
    res.status(500).json({ 
      error: 'Proxy server error',
      details: error.message 
    });
  }
});

// Notion 데이터베이스 업데이트
app.patch('/api/notion/databases/:databaseId', async (req, res) => {
  try {
    const { databaseId } = req.params;
    const { apiKey, properties } = req.body;
    
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }
    
    console.log(`[Proxy] Updating database: ${databaseId}`);
    
    const response = await fetch(`${NOTION_API_BASE_URL}/databases/${databaseId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION,
      },
      body: JSON.stringify({ properties }),
    });
    
    if (!response.ok) {
      let errorMessage = `Notion API Error (${response.status})`;
      try {
        const errorData = await response.json();
        errorMessage += `: ${errorData.message || errorData.code || 'Unknown error'}`;
      } catch (e) {
        errorMessage += ': Failed to parse error response';
      }
      return res.status(response.status).json({ error: errorMessage });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('[Proxy] Update database error:', error);
    res.status(500).json({ 
      error: 'Proxy server error',
      details: error.message 
    });
  }
});

// Notion findOrCreatePageByTitle - 편의 엔드포인트
app.post('/api/notion/findOrCreateByTitle', async (req, res) => {
  try {
    const { apiKey, databaseId, title, properties, titlePropertyName = 'Name' } = req.body;
    
    if (!apiKey || !databaseId || !title) {
      return res.status(400).json({ error: 'API key, database ID, and title are required' });
    }
    
    console.log(`[Proxy] Finding or creating page with title: ${title}`);
    
    // Get database schema to check property types
    const schemaResponse = await fetch(`${NOTION_API_BASE_URL}/databases/${databaseId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Notion-Version': NOTION_VERSION,
      },
    });
    
    let databaseSchema = null;
    if (schemaResponse.ok) {
      databaseSchema = await schemaResponse.json();
      console.log(`[Proxy] Database schema loaded`);
    }
    
    // Fix Category property format based on actual database schema
    const fixedProperties = { ...properties };
    if (fixedProperties.Category && databaseSchema) {
      const categoryType = databaseSchema.properties?.Category?.type;
      console.log(`[Proxy] Category type in database: ${categoryType}`);
      
      if (categoryType === 'rich_text' && fixedProperties.Category.select) {
        // Convert select format to rich_text format
        const categoryValue = fixedProperties.Category.select.name;
        fixedProperties.Category = {
          rich_text: [{ text: { content: categoryValue } }]
        };
        console.log(`[Proxy] Converted Category from select to rich_text: ${categoryValue}`);
      } else if (categoryType === 'select' && fixedProperties.Category.rich_text) {
        // Convert rich_text format to select format
        const categoryValue = fixedProperties.Category.rich_text[0]?.text?.content || 'BLOG';
        fixedProperties.Category = {
          select: { name: categoryValue }
        };
        console.log(`[Proxy] Converted Category from rich_text to select: ${categoryValue}`);
      }
    }
    
    // First, query for existing pages with the same title
    const queryResponse = await fetch(`${NOTION_API_BASE_URL}/databases/${databaseId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION,
      },
      body: JSON.stringify({
        filter: {
          property: titlePropertyName,
          title: { equals: title },
        },
      }),
    });
    
    if (!queryResponse.ok) {
      const errorData = await queryResponse.json();
      throw new Error(`Query failed: ${errorData.message || 'Unknown error'}`);
    }
    
    const queryData = await queryResponse.json();
    
    if (queryData.results && queryData.results.length > 0) {
      // Update existing page
      const pageId = queryData.results[0].id;
      console.log(`[Proxy] Updating existing page: ${pageId}`);
      
      const updateResponse = await fetch(`${NOTION_API_BASE_URL}/pages/${pageId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Notion-Version': NOTION_VERSION,
        },
        body: JSON.stringify({ properties: fixedProperties }),
      });
      
      if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        console.error(`[Proxy] Update error details:`, errorData);
        throw new Error(`Update failed: ${errorData.message || 'Unknown error'}`);
      }
      
      const updateData = await updateResponse.json();
      res.json(updateData);
    } else {
      // Create new page
      console.log(`[Proxy] Creating new page with title: ${title}`);
      
      const newPageProperties = {
        ...fixedProperties,
        [titlePropertyName]: { title: [{ text: { content: title } }] },
      };
      
      const createResponse = await fetch(`${NOTION_API_BASE_URL}/pages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Notion-Version': NOTION_VERSION,
        },
        body: JSON.stringify({
          parent: { database_id: databaseId },
          properties: newPageProperties,
        }),
      });
      
      if (!createResponse.ok) {
        const errorData = await createResponse.json();
        console.error(`[Proxy] Create error details:`, errorData);
        throw new Error(`Create failed: ${errorData.message || 'Unknown error'}`);
      }
      
      const createData = await createResponse.json();
      res.json(createData);
    }
  } catch (error) {
    console.error('[Proxy] FindOrCreate error:', error);
    res.status(500).json({ 
      error: 'Failed to find or create page',
      details: error.message 
    });
  }
});

// Database 스키마 자동 업데이트
app.post('/api/notion/setup-database', async (req, res) => {
  try {
    const { apiKey, databaseId } = req.body;
    
    if (!apiKey || !databaseId) {
      return res.status(400).json({ error: 'API key and database ID are required' });
    }
    
    console.log(`[Proxy] Setting up database schema for: ${databaseId}`);
    
    // First, get current database schema
    const getResponse = await fetch(`${NOTION_API_BASE_URL}/databases/${databaseId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Notion-Version': NOTION_VERSION,
      },
    });
    
    if (!getResponse.ok) {
      const error = await getResponse.json();
      return res.status(getResponse.status).json({ 
        error: 'Failed to get database', 
        details: error.message 
      });
    }
    
    const database = await getResponse.json();
    const existingProperties = Object.keys(database.properties);
    console.log(`[Proxy] Existing properties: ${existingProperties.join(', ')}`);
    
    // Define required properties
    const requiredProperties = {
      Description: {
        rich_text: {}
      },
      PromptText: {
        rich_text: {}
      },
      Category: {
        select: {
          options: [
            { name: 'BLOG', color: 'blue' },
            { name: 'EMAIL', color: 'green' },
            { name: 'SOCIAL', color: 'yellow' },
            { name: 'VIDEO', color: 'red' },
            { name: 'PRODUCT', color: 'purple' }
          ]
        }
      }
    };
    
    // Filter out properties that already exist
    const propertiesToAdd = {};
    let needsUpdate = false;
    
    for (const [propName, propConfig] of Object.entries(requiredProperties)) {
      if (!existingProperties.includes(propName)) {
        propertiesToAdd[propName] = propConfig;
        needsUpdate = true;
        console.log(`[Proxy] Will add property: ${propName}`);
      } else {
        console.log(`[Proxy] Property already exists: ${propName}`);
      }
    }
    
    if (!needsUpdate) {
      console.log(`[Proxy] Database already has all required properties`);
      return res.json({ 
        success: true, 
        message: 'Database already has all required properties',
        properties: existingProperties 
      });
    }
    
    // Update database schema
    console.log(`[Proxy] Updating database schema...`);
    const updateResponse = await fetch(`${NOTION_API_BASE_URL}/databases/${databaseId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION,
      },
      body: JSON.stringify({
        properties: propertiesToAdd
      }),
    });
    
    if (!updateResponse.ok) {
      const error = await updateResponse.json();
      return res.status(updateResponse.status).json({ 
        error: 'Failed to update database schema', 
        details: error.message 
      });
    }
    
    const updatedDatabase = await updateResponse.json();
    const newProperties = Object.keys(updatedDatabase.properties);
    
    console.log(`[Proxy] Database schema updated successfully`);
    res.json({ 
      success: true, 
      message: 'Database schema updated successfully',
      addedProperties: Object.keys(propertiesToAdd),
      allProperties: newProperties
    });
    
  } catch (error) {
    console.error('[Proxy] Setup database error:', error);
    res.status(500).json({ 
      error: 'Failed to setup database',
      details: error.message 
    });
  }
});

// 헬스체크 엔드포인트
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Proxy server is running' });
});

// Serve built SPA assets
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// SPA fallback for client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Server] Running on http://0.0.0.0:${PORT}`);
  console.log(`[Server] Serving SPA from ${distPath}`);
});