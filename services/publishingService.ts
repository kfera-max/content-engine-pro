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
    // Use proxy server instead of direct WordPress API call
    const proxyUrl = 'http://192.168.0.202:3001/api/wordpress/publish';
    
    // Debug logging
    logService.log(LogLevel.INFO, `Publishing to WordPress via proxy server`);
    logService.log(LogLevel.INFO, `WordPress site: ${account.websiteUrl}`);
    logService.log(LogLevel.INFO, `Using username: ${account.username}`);
    
    try {
        const response = await fetch(proxyUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                content: {
                    wpPostTitle: content.wpPostTitle,
                    wpContentHTML: content.wpContentHTML,
                    wpSlug: content.wpSlug,
                    wpExcerpt: content.wpExcerpt,
                },
                account: {
                    websiteUrl: account.websiteUrl,
                    username: account.username,
                    appPassword: account.appPassword,
                }
            }),
        });

        if (!response.ok) {
            let errorMessage = `Status: ${response.status}`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.error || errorData.details || 'Failed to publish';
            } catch (e) {
                errorMessage = `Proxy server error (${response.status}): ${response.statusText}`;
            }
            throw new Error(errorMessage);
        }

        const responseData = await response.json();
        if (responseData.success) {
            logService.log(LogLevel.INFO, `Successfully published to WordPress: ${responseData.url}`);
            return responseData.url;
        } else {
            throw new Error(responseData.error || 'Unknown error');
        }
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown network error';
        logService.log(LogLevel.ERROR, `Failed to publish to WordPress: ${errorMessage}`);
        
        // Check for common issues
        if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
            logService.log(LogLevel.ERROR, 'Proxy server connection error: Make sure the proxy server is running on port 3001');
        } else if (errorMessage.includes('Authentication failed')) {
            logService.log(LogLevel.ERROR, 'WordPress authentication failed: Check Application Password');
        }
        
        // Re-throw to be caught by the caller UI
        throw new Error(`Failed to publish to WordPress. ${errorMessage}`);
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