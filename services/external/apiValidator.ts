// API Validator Service
// Tests the validity of all external API credentials

import { youtubeApiService } from './youtubeApi';
import { instagramApiService } from './instagramApi';
import { twitterApiService } from './twitterApi';
import { linkedInApiService } from './linkedinApi';
import { wordpressApiService } from './wordpressApi';

interface APIValidationResult {
  service: string;
  isValid: boolean;
  error?: string;
  hasCredentials: boolean;
}

export class APIValidatorService {
  async validateAllAPIs(): Promise<APIValidationResult[]> {
    const results: APIValidationResult[] = [];

    // YouTube API
    results.push(await this.validateYouTube());

    // Instagram API
    results.push(await this.validateInstagram());

    // Twitter API
    results.push(await this.validateTwitter());

    // LinkedIn API
    results.push(await this.validateLinkedIn());

    // WordPress API
    results.push(await this.validateWordPress());

    return results;
  }

  private async validateYouTube(): Promise<APIValidationResult> {
    const hasCredentials = !!import.meta.env.VITE_YOUTUBE_API_KEY;

    if (!hasCredentials) {
      return {
        service: 'YouTube',
        isValid: false,
        hasCredentials: false,
        error: 'Missing VITE_YOUTUBE_API_KEY'
      };
    }

    try {
      const isValid = await youtubeApiService.validateApiKey();
      return {
        service: 'YouTube',
        isValid,
        hasCredentials: true,
        error: isValid ? undefined : 'Invalid API key'
      };
    } catch (error) {
      return {
        service: 'YouTube',
        isValid: false,
        hasCredentials: true,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async validateInstagram(): Promise<APIValidationResult> {
    const hasCredentials = !!import.meta.env.VITE_INSTAGRAM_ACCESS_TOKEN;

    if (!hasCredentials) {
      return {
        service: 'Instagram',
        isValid: false,
        hasCredentials: false,
        error: 'Missing VITE_INSTAGRAM_ACCESS_TOKEN'
      };
    }

    try {
      const isValid = await instagramApiService.validateAccessToken();
      return {
        service: 'Instagram',
        isValid,
        hasCredentials: true,
        error: isValid ? undefined : 'Invalid access token'
      };
    } catch (error) {
      return {
        service: 'Instagram',
        isValid: false,
        hasCredentials: true,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async validateTwitter(): Promise<APIValidationResult> {
    const hasCredentials = !!import.meta.env.VITE_TWITTER_BEARER_TOKEN;

    if (!hasCredentials) {
      return {
        service: 'Twitter',
        isValid: false,
        hasCredentials: false,
        error: 'Missing VITE_TWITTER_BEARER_TOKEN'
      };
    }

    try {
      const isValid = await twitterApiService.validateBearerToken();
      return {
        service: 'Twitter',
        isValid,
        hasCredentials: true,
        error: isValid ? undefined : 'Invalid bearer token'
      };
    } catch (error) {
      return {
        service: 'Twitter',
        isValid: false,
        hasCredentials: true,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async validateLinkedIn(): Promise<APIValidationResult> {
    const hasCredentials = !!import.meta.env.VITE_LINKEDIN_ACCESS_TOKEN;

    if (!hasCredentials) {
      return {
        service: 'LinkedIn',
        isValid: false,
        hasCredentials: false,
        error: 'Missing VITE_LINKEDIN_ACCESS_TOKEN'
      };
    }

    try {
      const isValid = await linkedInApiService.validateAccessToken();
      return {
        service: 'LinkedIn',
        isValid,
        hasCredentials: true,
        error: isValid ? undefined : 'Invalid access token'
      };
    } catch (error) {
      return {
        service: 'LinkedIn',
        isValid: false,
        hasCredentials: true,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async validateWordPress(): Promise<APIValidationResult> {
    const hasUrl = !!import.meta.env.VITE_WORDPRESS_URL;
    const hasUsername = !!import.meta.env.VITE_WORDPRESS_USERNAME;
    const hasPassword = !!import.meta.env.VITE_WORDPRESS_APP_PASSWORD;

    const hasCredentials = hasUrl && hasUsername && hasPassword;

    if (!hasUrl) {
      return {
        service: 'WordPress',
        isValid: false,
        hasCredentials: false,
        error: 'Missing VITE_WORDPRESS_URL'
      };
    }

    try {
      // Test connection (works without auth)
      const connectionValid = await wordpressApiService.validateConnection();

      if (!connectionValid) {
        return {
          service: 'WordPress',
          isValid: false,
          hasCredentials,
          error: 'Cannot connect to WordPress site'
        };
      }

      // Test authentication if credentials are provided
      if (hasCredentials) {
        const authValid = await wordpressApiService.validateAuthentication();
        return {
          service: 'WordPress',
          isValid: authValid,
          hasCredentials: true,
          error: authValid ? undefined : 'Invalid credentials'
        };
      }

      return {
        service: 'WordPress',
        isValid: true,
        hasCredentials: false,
        error: 'Connected (read-only, no auth credentials)'
      };
    } catch (error) {
      return {
        service: 'WordPress',
        isValid: false,
        hasCredentials,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  printValidationReport(results: APIValidationResult[]): void {
    console.log('\n========================================');
    console.log('External API Validation Report');
    console.log('========================================\n');

    const validAPIs = results.filter(r => r.isValid);
    const invalidAPIs = results.filter(r => !r.isValid && r.hasCredentials);
    const missingAPIs = results.filter(r => !r.hasCredentials);

    console.log(`✅ Valid APIs: ${validAPIs.length}`);
    validAPIs.forEach(api => {
      console.log(`  - ${api.service}`);
    });

    if (invalidAPIs.length > 0) {
      console.log(`\n❌ Invalid Credentials: ${invalidAPIs.length}`);
      invalidAPIs.forEach(api => {
        console.log(`  - ${api.service}: ${api.error}`);
      });
    }

    if (missingAPIs.length > 0) {
      console.log(`\n⚠️  Missing Credentials: ${missingAPIs.length}`);
      missingAPIs.forEach(api => {
        console.log(`  - ${api.service}: ${api.error}`);
      });
    }

    console.log('\n========================================\n');

    // Return summary
    const summary = {
      total: results.length,
      valid: validAPIs.length,
      invalid: invalidAPIs.length,
      missing: missingAPIs.length
    };

    console.log('Summary:', summary);
    console.log('\n');
  }
}

// Export singleton instance
export const apiValidatorService = new APIValidatorService();

// Export for use in components
export default APIValidatorService;