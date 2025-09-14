import axios, { AxiosInstance } from 'axios';

interface LinkedInProfile {
  id: string;
  firstName: string;
  lastName: string;
  headline?: string;
  profilePicture?: string;
  vanityName?: string;
  publicProfileUrl?: string;
  industry?: string;
  summary?: string;
}

interface LinkedInOrganization {
  id: string;
  name: string;
  vanityName?: string;
  logoUrl?: string;
  description?: string;
  websiteUrl?: string;
  industry?: string;
  followerCount?: number;
}

interface LinkedInPost {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  visibility: 'PUBLIC' | 'CONNECTIONS' | 'LOGGED_IN';
  shareMediaCategory?: 'NONE' | 'ARTICLE' | 'IMAGE' | 'VIDEO';
  media?: Array<{
    title?: string;
    description?: string;
    mediaUrl?: string;
    thumbnailUrl?: string;
  }>;
  statistics?: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
}

interface LinkedInShare {
  text: string;
  shareMediaCategory: 'NONE' | 'ARTICLE' | 'IMAGE' | 'VIDEO';
  media?: {
    title?: string;
    description?: string;
    mediaUrl?: string;
    thumbnailUrl?: string;
  };
  visibility?: 'PUBLIC' | 'CONNECTIONS';
}

interface LinkedInAnalytics {
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  engagementRate: number;
  averageViews: number;
  averageLikes: number;
  bestPerformingPost?: LinkedInPost;
  worstPerformingPost?: LinkedInPost;
  postingFrequency: {
    postsPerWeek: number;
    mostActiveDay: string;
  };
}

class LinkedInAPIService {
  private axiosInstance: AxiosInstance;
  private accessToken: string;
  private apiVersion: string = 'v2';
  private baseURL: string = 'https://api.linkedin.com';

  constructor() {
    this.accessToken = import.meta.env.VITE_LINKEDIN_ACCESS_TOKEN || '';

    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'LinkedIn-Version': '202305',
        'X-Restli-Protocol-Version': '2.0.0'
      }
    });
  }

  // Get Current User Profile
  async getCurrentUserProfile(): Promise<LinkedInProfile> {
    try {
      const response = await this.axiosInstance.get(`/${this.apiVersion}/me`, {
        params: {
          projection: '(id,firstName,lastName,profilePicture(displayImage~:playableStreams),headline,vanityName,publicProfileUrl)'
        }
      });

      const data = response.data;
      return {
        id: data.id,
        firstName: data.firstName.localized.en_US,
        lastName: data.lastName.localized.en_US,
        headline: data.headline?.localized?.en_US,
        vanityName: data.vanityName,
        publicProfileUrl: `https://www.linkedin.com/in/${data.vanityName}`,
        profilePicture: this.extractProfilePicture(data.profilePicture)
      };
    } catch (error) {
      console.error('Error fetching LinkedIn profile:', error);
      throw error;
    }
  }

  // Extract Profile Picture URL
  private extractProfilePicture(profilePicture: any): string | undefined {
    if (!profilePicture || !profilePicture['displayImage~']) {
      return undefined;
    }

    const elements = profilePicture['displayImage~'].elements;
    if (elements && elements.length > 0) {
      const identifiers = elements[0].identifiers;
      if (identifiers && identifiers.length > 0) {
        return identifiers[0].identifier;
      }
    }

    return undefined;
  }

  // Share Content
  async shareContent(share: LinkedInShare): Promise<any> {
    try {
      const authorId = await this.getCurrentUserId();

      const requestBody: any = {
        author: `urn:li:person:${authorId}`,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: {
              text: share.text
            },
            shareMediaCategory: share.shareMediaCategory
          }
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': share.visibility || 'PUBLIC'
        }
      };

      // Add media if provided
      if (share.media && share.shareMediaCategory !== 'NONE') {
        requestBody.specificContent['com.linkedin.ugc.ShareContent'].media = [{
          status: 'READY',
          description: {
            text: share.media.description || ''
          },
          title: {
            text: share.media.title || ''
          },
          originalUrl: share.media.mediaUrl
        }];

        if (share.media.thumbnailUrl) {
          requestBody.specificContent['com.linkedin.ugc.ShareContent'].media[0].thumbnails = [{
            url: share.media.thumbnailUrl
          }];
        }
      }

      const response = await this.axiosInstance.post(`/${this.apiVersion}/ugcPosts`, requestBody);
      return response.data;
    } catch (error) {
      console.error('Error sharing content on LinkedIn:', error);
      throw error;
    }
  }

  // Get Current User ID
  private async getCurrentUserId(): Promise<string> {
    try {
      const profile = await this.getCurrentUserProfile();
      return profile.id;
    } catch (error) {
      console.error('Error getting current user ID:', error);
      throw error;
    }
  }

  // Get User Posts
  async getUserPosts(userId?: string, count: number = 50): Promise<LinkedInPost[]> {
    try {
      const authorId = userId || await this.getCurrentUserId();

      const response = await this.axiosInstance.get(`/${this.apiVersion}/ugcPosts`, {
        params: {
          q: 'authors',
          authors: `urn:li:person:${authorId}`,
          count,
          sortBy: 'CREATED'
        }
      });

      const posts: LinkedInPost[] = [];

      if (response.data.elements) {
        for (const element of response.data.elements) {
          const post = await this.parsePost(element);
          if (post) {
            posts.push(post);
          }
        }
      }

      return posts;
    } catch (error) {
      console.error('Error fetching user posts:', error);
      throw error;
    }
  }

  // Parse Post Data
  private async parsePost(element: any): Promise<LinkedInPost | null> {
    try {
      const specificContent = element.specificContent?.['com.linkedin.ugc.ShareContent'];
      if (!specificContent) return null;

      const post: LinkedInPost = {
        id: element.id,
        text: specificContent.shareCommentary?.text || '',
        author: element.author,
        createdAt: new Date(element.created.time).toISOString(),
        visibility: element.visibility?.['com.linkedin.ugc.MemberNetworkVisibility'] || 'PUBLIC',
        shareMediaCategory: specificContent.shareMediaCategory
      };

      // Parse media if present
      if (specificContent.media && specificContent.media.length > 0) {
        post.media = specificContent.media.map((m: any) => ({
          title: m.title?.text,
          description: m.description?.text,
          mediaUrl: m.originalUrl,
          thumbnailUrl: m.thumbnails?.[0]?.url
        }));
      }

      // Get statistics if available
      const stats = await this.getPostStatistics(element.id);
      if (stats) {
        post.statistics = stats;
      }

      return post;
    } catch (error) {
      console.error('Error parsing post:', error);
      return null;
    }
  }

  // Get Post Statistics
  private async getPostStatistics(postId: string): Promise<any> {
    try {
      const response = await this.axiosInstance.get(
        `/${this.apiVersion}/socialActions/${postId}`,
        {
          params: {
            projection: '(likes,comments,shares)'
          }
        }
      );

      if (response.data) {
        return {
          likes: response.data.likes?.totalLikes || 0,
          comments: response.data.comments?.totalComments || 0,
          shares: response.data.shares?.totalShares || 0,
          views: 0 // Views require analytics API access
        };
      }

      return null;
    } catch (error) {
      // Statistics might not be available for all posts
      return null;
    }
  }

  // Get Organization Details
  async getOrganization(organizationId: string): Promise<LinkedInOrganization> {
    try {
      const response = await this.axiosInstance.get(
        `/${this.apiVersion}/organizations/${organizationId}`,
        {
          params: {
            projection: '(id,name,vanityName,description,websiteUrl,industry,logoV2)'
          }
        }
      );

      const data = response.data;
      return {
        id: data.id,
        name: data.name,
        vanityName: data.vanityName,
        description: data.description?.localized?.en_US,
        websiteUrl: data.websiteUrl,
        industry: data.industry,
        logoUrl: this.extractOrganizationLogo(data.logoV2)
      };
    } catch (error) {
      console.error('Error fetching organization details:', error);
      throw error;
    }
  }

  // Extract Organization Logo
  private extractOrganizationLogo(logoV2: any): string | undefined {
    if (!logoV2?.original) return undefined;

    const elements = logoV2.original?.['com.linkedin.digitalmedia.mediaartifact.StillImage']?.storageAspectRatio?.formatted;
    if (elements) {
      return elements.rootUrl + elements.artifacts[0].fileIdentifyingUrlPathSegment;
    }

    return undefined;
  }

  // Get Organization Posts
  async getOrganizationPosts(organizationId: string, count: number = 50): Promise<LinkedInPost[]> {
    try {
      const response = await this.axiosInstance.get(`/${this.apiVersion}/ugcPosts`, {
        params: {
          q: 'authors',
          authors: `urn:li:organization:${organizationId}`,
          count,
          sortBy: 'CREATED'
        }
      });

      const posts: LinkedInPost[] = [];

      if (response.data.elements) {
        for (const element of response.data.elements) {
          const post = await this.parsePost(element);
          if (post) {
            posts.push(post);
          }
        }
      }

      return posts;
    } catch (error) {
      console.error('Error fetching organization posts:', error);
      throw error;
    }
  }

  // Analyze User Performance
  async analyzeUserPerformance(userId?: string, postCount: number = 50): Promise<LinkedInAnalytics> {
    try {
      const posts = await this.getUserPosts(userId, postCount);

      let totalViews = 0;
      let totalLikes = 0;
      let totalComments = 0;
      let totalShares = 0;
      let bestEngagement = 0;
      let worstEngagement = Infinity;
      let bestPost: LinkedInPost | undefined;
      let worstPost: LinkedInPost | undefined;

      const dayCount: { [key: string]: number } = {};

      posts.forEach(post => {
        if (post.statistics) {
          totalViews += post.statistics.views;
          totalLikes += post.statistics.likes;
          totalComments += post.statistics.comments;
          totalShares += post.statistics.shares;

          const engagement = post.statistics.likes +
            post.statistics.comments + post.statistics.shares;

          if (engagement > bestEngagement) {
            bestEngagement = engagement;
            bestPost = post;
          }

          if (engagement < worstEngagement) {
            worstEngagement = engagement;
            worstPost = post;
          }
        }

        // Count posts by day of week
        const day = new Date(post.createdAt).toLocaleDateString('en-US', { weekday: 'long' });
        dayCount[day] = (dayCount[day] || 0) + 1;
      });

      const postCountAnalyzed = posts.length || 1;

      // Calculate engagement rate
      const totalEngagement = totalLikes + totalComments + totalShares;
      const engagementRate = totalViews > 0 ?
        (totalEngagement / totalViews) * 100 : 0;

      // Find most active day
      const mostActiveDay = Object.entries(dayCount)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';

      // Calculate posting frequency
      let postsPerWeek = 0;
      if (posts.length > 0) {
        const oldestPost = posts[posts.length - 1];
        const newestPost = posts[0];
        const weeksDiff = Math.ceil(
          (new Date(newestPost.createdAt).getTime() - new Date(oldestPost.createdAt).getTime())
          / (1000 * 60 * 60 * 24 * 7)
        );
        postsPerWeek = posts.length / (weeksDiff || 1);
      }

      return {
        totalViews,
        totalLikes,
        totalComments,
        totalShares,
        engagementRate,
        averageViews: totalViews / postCountAnalyzed,
        averageLikes: totalLikes / postCountAnalyzed,
        bestPerformingPost: bestPost,
        worstPerformingPost: worstPost,
        postingFrequency: {
          postsPerWeek,
          mostActiveDay
        }
      };
    } catch (error) {
      console.error('Error analyzing user performance:', error);
      throw error;
    }
  }

  // Generate Content Recommendations
  generateContentRecommendations(analytics: LinkedInAnalytics): string[] {
    const recommendations: string[] = [];

    // Engagement rate recommendations
    if (analytics.engagementRate < 2) {
      recommendations.push('Focus on creating more engaging content with questions, polls, or industry insights');
    }

    // Posting frequency
    if (analytics.postingFrequency.postsPerWeek < 2) {
      recommendations.push('Increase posting frequency to 2-3 times per week for better visibility');
    } else if (analytics.postingFrequency.postsPerWeek > 10) {
      recommendations.push('Consider reducing posting frequency to maintain quality over quantity');
    }

    // Best performing content
    if (analytics.bestPerformingPost) {
      recommendations.push('Analyze your best performing post to understand what resonates with your network');
    }

    // Day optimization
    recommendations.push(`Your most active posting day is ${analytics.postingFrequency.mostActiveDay}. Continue posting on this day for maximum reach`);

    // Content variety
    if (analytics.bestPerformingPost?.shareMediaCategory === 'IMAGE' ||
        analytics.bestPerformingPost?.shareMediaCategory === 'VIDEO') {
      recommendations.push('Visual content performs well. Include more images and videos in your posts');
    }

    // Engagement tactics
    if (analytics.averageLikes > 0 && analytics.totalComments / analytics.totalLikes < 0.1) {
      recommendations.push('Encourage more discussions by ending posts with open-ended questions');
    }

    return recommendations;
  }

  // Search Content
  async searchContent(keywords: string, count: number = 25): Promise<any> {
    try {
      // LinkedIn's search API requires specific permissions
      // This is a placeholder for the functionality
      console.log('Search functionality requires elevated API permissions');
      return [];
    } catch (error) {
      console.error('Error searching content:', error);
      throw error;
    }
  }

  // Get Network Updates
  async getNetworkUpdates(count: number = 25): Promise<any> {
    try {
      // This endpoint requires specific permissions
      // Placeholder for network feed functionality
      console.log('Network updates require elevated API permissions');
      return [];
    } catch (error) {
      console.error('Error fetching network updates:', error);
      throw error;
    }
  }

  // Validate Access Token
  async validateAccessToken(): Promise<boolean> {
    try {
      if (!this.accessToken) {
        return false;
      }

      await this.getCurrentUserProfile();
      return true;
    } catch (error) {
      console.error('Invalid LinkedIn access token:', error);
      return false;
    }
  }

  // OAuth 2.0 Flow Helper
  getAuthorizationUrl(clientId: string, redirectUri: string, scope: string[]): string {
    const baseUrl = 'https://www.linkedin.com/oauth/v2/authorization';
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: scope.join(' ')
    });

    return `${baseUrl}?${params.toString()}`;
  }

  // Exchange Authorization Code for Access Token
  async exchangeCodeForToken(
    code: string,
    clientId: string,
    clientSecret: string,
    redirectUri: string
  ): Promise<string | null> {
    try {
      const response = await axios.post('https://www.linkedin.com/oauth/v2/accessToken', null, {
        params: {
          grant_type: 'authorization_code',
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri
        }
      });

      if (response.data.access_token) {
        this.accessToken = response.data.access_token;
        return response.data.access_token;
      }

      return null;
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return null;
    }
  }
}

// Export singleton instance
export const linkedInApiService = new LinkedInAPIService();

// Export class for testing
export default LinkedInAPIService;