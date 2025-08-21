import type { UserConfig, LogEntry, SystemConfig, ContentItem } from '../types';
import { logService } from './logService';
import { LogLevel } from '../types';

const NOTION_API_BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

// Determine if we should use proxy (browser environment)
const USE_PROXY = typeof window !== 'undefined';

// Dynamic proxy URL based on current host
const getProxyBaseUrl = () => {
    if (typeof window === 'undefined') {
        return 'http://localhost:3001/api/notion';
    }
    
    // Use the same host as the frontend but on port 3001
    const host = window.location.hostname;
    const proxyUrl = `http://${host}:3001/api/notion`;
    console.log('[NotionService] Proxy URL:', proxyUrl);
    return proxyUrl;
};

// --- Generic Notion API Fetcher ---
const notionFetch = async (endpoint: string, apiKey: string, options: RequestInit = {}) => {
    try {
        console.log('[NotionService] notionFetch called with:', { endpoint, method: options.method || 'GET', USE_PROXY });
        // Use proxy server in browser environment to avoid CORS
        if (USE_PROXY) {
            const PROXY_BASE_URL = getProxyBaseUrl(); // Get fresh URL each time
            console.log('[NotionService] Using proxy. Base URL:', PROXY_BASE_URL);
            console.log('[NotionService] Endpoint:', endpoint);
            console.log('[NotionService] Method:', options.method || 'GET');
            // For proxy, we need to handle the endpoint differently
            let proxyUrl = '';
            let proxyBody: any = { apiKey };
            
            if (endpoint.includes('/databases/') && endpoint.includes('/query')) {
                // Database query
                const databaseId = endpoint.match(/databases\/([^/]+)\/query/)?.[1];
                proxyUrl = `${PROXY_BASE_URL}/databases/${databaseId}/query`;
                if (options.body) {
                    const bodyData = JSON.parse(options.body as string);
                    proxyBody = { apiKey, ...bodyData };
                }
            } else if (endpoint.startsWith('/databases/') && options.method === 'GET') {
                // Get database schema
                const databaseId = endpoint.replace('/databases/', '');
                proxyUrl = `${PROXY_BASE_URL}/databases/${databaseId}?apiKey=${encodeURIComponent(apiKey)}`;
                proxyBody = null; // GET request doesn't have a body
            } else if (endpoint.startsWith('/databases/') && options.method === 'PATCH') {
                // Update database schema
                const databaseId = endpoint.replace('/databases/', '');
                proxyUrl = `${PROXY_BASE_URL}/databases/${databaseId}`;
                if (options.body) {
                    const bodyData = JSON.parse(options.body as string);
                    proxyBody = { apiKey, ...bodyData };
                }
            } else if (endpoint === '/pages' && options.method === 'POST') {
                // Create page
                proxyUrl = `${getProxyBaseUrl()}/pages`;
                if (options.body) {
                    const bodyData = JSON.parse(options.body as string);
                    proxyBody = { apiKey, ...bodyData };
                }
            } else if (endpoint.startsWith('/pages/') && options.method === 'PATCH') {
                // Update page
                const pageId = endpoint.replace('/pages/', '');
                proxyUrl = `${getProxyBaseUrl()}/pages/${pageId}`;
                if (options.body) {
                    const bodyData = JSON.parse(options.body as string);
                    proxyBody = { apiKey, ...bodyData };
                }
            } else {
                // Fallback to direct API call for unsupported endpoints
                console.warn('Unsupported endpoint for proxy, attempting direct call:', endpoint);
                return notionDirectFetch(endpoint, apiKey, options);
            }
            
            const response = await fetch(proxyUrl, {
                method: options.method || 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: proxyBody ? JSON.stringify(proxyBody) : undefined,
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `Proxy request failed (${response.status})`);
            }
            
            return response.json();
        } else {
            // Server-side or non-browser environment - use direct API
            return notionDirectFetch(endpoint, apiKey, options);
        }
    } catch (error) {
        if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
            throw new Error('Network error: Unable to connect. Please ensure the proxy server is running (npm run server).');
        }
        throw error;
    }
};

// Direct Notion API call (for server-side or when proxy is not available)
const notionDirectFetch = async (endpoint: string, apiKey: string, options: RequestInit = {}) => {
    const response = await fetch(`${NOTION_API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Notion-Version': NOTION_VERSION,
            ...options.headers,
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
        throw new Error(errorMessage);
    }
    return response.json();
};

// --- New Generic Database Schema Functions ---
export const getDatabase = async (apiKey: string, databaseId: string): Promise<any> => {
    return notionFetch(`/databases/${databaseId}`, apiKey, {
        method: 'GET',
    });
};

export const updateDatabase = async (apiKey: string, databaseId: string, propertiesToAdd: any): Promise<any> => {
    return notionFetch(`/databases/${databaseId}`, apiKey, {
        method: 'PATCH',
        body: JSON.stringify({ properties: propertiesToAdd }),
    });
};


// --- New Generic Database Functions ---
export const queryDatabase = async (apiKey: string, databaseId: string, filter?: any): Promise<any[]> => {
    const body = filter ? { filter } : {};
    const data = await notionFetch(`/databases/${databaseId}/query`, apiKey, {
        method: 'POST',
        body: JSON.stringify(body),
    });
    return data.results;
};

export const createPage = async (apiKey: string, databaseId: string, properties: any): Promise<any> => {
    return notionFetch('/pages', apiKey, {
        method: 'POST',
        body: JSON.stringify({ parent: { database_id: databaseId }, properties }),
    });
};

export const updatePage = async (apiKey: string, pageId: string, properties: any): Promise<any> => {
    return notionFetch(`/pages/${pageId}`, apiKey, {
        method: 'PATCH',
        body: JSON.stringify({ properties }),
    });
};

export const archivePage = async (apiKey: string, pageId: string): Promise<any> => {
    return notionFetch(`/pages/${pageId}`, apiKey, {
        method: 'PATCH',
        body: JSON.stringify({ archived: true }),
    });
};

export const findOrCreatePageByTitle = async (
    apiKey: string,
    databaseId: string,
    title: string,
    properties: any,
    titlePropertyName: string = 'Name'
): Promise<any> => {
    // Use proxy endpoint for browser environment
    if (USE_PROXY) {
        try {
            const proxyUrl = `${getProxyBaseUrl()}/findOrCreateByTitle`;
            console.log('[NotionService] findOrCreatePageByTitle via proxy:', proxyUrl);
            const response = await fetch(proxyUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    apiKey,
                    databaseId,
                    title,
                    properties,
                    titlePropertyName,
                }),
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || errorData.details || 'Failed to find or create page');
            }
            
            return response.json();
        } catch (error) {
            if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
                throw new Error('Cannot connect to proxy server. Please ensure the server is running with: npm run server');
            }
            throw error;
        }
    }
    
    // Original implementation for server-side
    const existingPages = await queryDatabase(apiKey, databaseId, {
        property: titlePropertyName,
        title: { equals: title },
    });

    if (existingPages.length > 0) {
        // Update the existing page
        const pageId = existingPages[0].id;
        return updatePage(apiKey, pageId, properties);
    } else {
        // Create a new page
        const newPageProperties = {
            ...properties,
            [titlePropertyName]: { title: [{ text: { content: title } }] },
        };
        return createPage(apiKey, databaseId, newPageProperties);
    }
};

export const saveContentToNotion = async (content: ContentItem, config: UserConfig, userId: string): Promise<void> => {
    if (!config.notionApiKey || !config.notionDatabaseId) {
        logService.log(LogLevel.WARN, 'User tried to save to Notion, but config is missing.', { userId });
        return;
    }
    
    try {
        const properties = {
            'Status': { select: { name: content.status } },
            'CreatedDate': { date: { start: content.createdDate } },
            'SEOKeyword': { rich_text: [{ text: { content: content.seoFocusKeyword || '' } }] },
            // Storing the full object as a JSON string for easy backup and viewing
            'ContentJSON': { rich_text: [{ text: { content: JSON.stringify(content, null, 2) } }] }
        };

        // Note: The user's Notion DB must have these properties:
        // - 'Topic' (Title)
        // - 'Status' (Select)
        // - 'CreatedDate' (Date)
        // - 'SEOKeyword' (Rich Text)
        // - 'ContentJSON' (Rich Text)

        await findOrCreatePageByTitle(
            config.notionApiKey,
            config.notionDatabaseId,
            content.topic, // The title of the page
            properties,
            'Topic' // The name of the title property in the Notion DB
        );
        logService.log(LogLevel.INFO, `Content "${content.topic}" saved to user's Notion.`, { userId });

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logService.log(LogLevel.ERROR, `Failed to save content to Notion. Error: ${errorMessage}`, { userId });
    }
};


// --- Legacy Functions (can be deprecated or refactored later) ---
export const logToNotion = async (log: LogEntry, config: SystemConfig): Promise<void> => {
    // Skip Notion logging in browser environment to avoid CORS issues
    // This should be handled by a backend proxy server
    if (typeof window !== 'undefined') {
        return; // Skip in browser environment
    }
    
    if (!config.logDbNotionApiKey || !config.logDbNotionDatabaseId) {
        return; // Silently fail if not configured
    }

    // NOTE: Log DB must have these properties:
    // - 'Message' (Title)
    // - 'Level' (Select)
    // - 'Timestamp' (Date)
    // - 'UserID' (Rich Text)
    const properties = {
        'Message': { title: [{ text: { content: log.message } }] },
        'Level': { select: { name: log.level } },
        'Timestamp': { date: { start: log.timestamp } },
        'UserID': { rich_text: [{ text: { content: log.userId || 'System' } }] }
    };

    try {
        await createPage(config.logDbNotionApiKey, config.logDbNotionDatabaseId, properties);
    } catch (error) {
        console.error('Network error while sending log to Notion:', error);
    }
};