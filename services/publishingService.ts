import type { ContentItem, PlatformAccount, WordPressAccount } from '../types';
import { logService } from './logService';
import { LogLevel } from '../types';

// This service now mixes real API calls with simulations.

const generateMockUrl = (account: PlatformAccount, slug: string): string => {
    const safeSlug = encodeURIComponent(slug);
    switch (account.platform) {
        // WordPress is now handled by a real API call.
        case 'Blogger':
            return `https://your-blog.blogspot.com/${new Date().getFullYear()}/${new Date().getMonth() + 1}/${safeSlug}.html`;
        case 'Tistory':
            return `https://${(account as any).blogName || 'your-tistory'}.tistory.com/entry/${safeSlug}`;
        case 'X':
            return `https://x.com/your_handle/status/${Date.now()}`;
        case 'Threads':
            return `https://www.threads.net/t/${Date.now()}`;
        default:
            return `https://example.com/published/${safeSlug}`;
    }
}

const publishToWordPress = async (
    content: ContentItem,
    account: WordPressAccount
): Promise<string> => {
    const apiUrl = `${account.websiteUrl.replace(/\/$/, '')}/wp-json/wp/v2/posts`;
    const credentials = btoa(`${account.username}:${account.appPassword}`);
    
    const body = {
        title: content.wpPostTitle,
        content: content.wpContentHTML,
        status: 'publish',
        slug: content.wpSlug,
        excerpt: content.wpExcerpt,
        // Note: Categories & tags by name is not standard.
        // It often requires a separate lookup to get IDs or a plugin.
        // For simplicity, we are omitting them from the direct API call to prevent errors.
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Basic ${credentials}`,
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`WordPress API Error (${response.status}): ${errorData.message || 'Failed to publish'}`);
        }

        const responseData = await response.json();
        return responseData.link; // The URL of the newly created post
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown network error';
        logService.log(LogLevel.ERROR, `Failed to publish to WordPress: ${errorMessage}`);
        // Re-throw to be caught by the caller UI
        throw new Error(`Failed to publish to WordPress. Check credentials and URL. Details: ${errorMessage}`);
    }
};


export const publishContent = async (
    content: ContentItem,
    account: PlatformAccount
): Promise<string> => {
    logService.log(LogLevel.INFO, `Initiating publishing for "${content.topic}" to ${account.platform} (Account ID: ${account.id}).`);
    
    if (account.platform === 'WordPress') {
        const url = await publishToWordPress(content, account as WordPressAccount);
        logService.log(LogLevel.INFO, `Successfully published "${content.topic}" to ${account.platform}. URL: ${url}`);
        return url;
    } else {
        // Fallback for other platforms - still a simulation
        logService.log(LogLevel.WARN, `Publishing for ${account.platform} is a simulation. No real post was created.`);
        await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate network latency
        const mockUrl = generateMockUrl(account, content.wpSlug);
        logService.log(LogLevel.INFO, `Successfully simulated publishing "${content.topic}" to ${account.platform}. URL: ${mockUrl}`);
        return mockUrl;
    }
};