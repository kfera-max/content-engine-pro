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
    // Use backend proxy for WordPress publish to avoid CORS and credential exposure
    try {
        const response = await fetch('/api/wordpress/publish', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content, account })
        });

        if (!response.ok) {
            let errorMessage = `WordPress publish failed (${response.status})`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.error || errorMessage;
            } catch {}
            throw new Error(errorMessage);
        }

        const data = await response.json();
        return data.url as string;
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown network error';
        logService.log(LogLevel.ERROR, `Failed to publish to WordPress via proxy: ${errorMessage}`);
        throw new Error(`Failed to publish to WordPress. Details: ${errorMessage}`);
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