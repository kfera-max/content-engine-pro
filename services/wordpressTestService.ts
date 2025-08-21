import type { WordPressAccount } from '../types';
import { logService } from './logService';
import { LogLevel } from '../types';

export const testWordPressConnection = async (account: WordPressAccount): Promise<boolean> => {
    const proxyUrl = 'http://192.168.0.202:3001/api/wordpress/test';
    
    logService.log(LogLevel.INFO, `Testing WordPress connection for ${account.username}`);
    
    try {
        const response = await fetch(proxyUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                account: {
                    websiteUrl: account.websiteUrl,
                    username: account.username,
                    appPassword: account.appPassword,
                }
            }),
        });

        const data = await response.json();
        
        if (response.ok && data.success) {
            logService.log(LogLevel.INFO, `WordPress connection test successful: ${data.message}`);
            return true;
        } else {
            logService.log(LogLevel.ERROR, `WordPress connection test failed: ${data.error || data.details}`);
            return false;
        }
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logService.log(LogLevel.ERROR, `WordPress connection test error: ${errorMessage}`);
        return false;
    }
};