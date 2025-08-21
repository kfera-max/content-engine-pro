import type { UserConfig, LogEntry, SystemConfig, ContentItem } from '../types';
import { logService } from './logService';
import { LogLevel } from '../types';

const NOTION_API_BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

// --- Generic Notion API Fetcher ---
const notionFetch = async (endpoint: string, apiKey: string, options: RequestInit = {}) => {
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
        const errorData = await response.json();
        throw new Error(`Notion API Error (${response.status}): ${errorData.message || 'Unknown error'}`);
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