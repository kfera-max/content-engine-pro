import axios, { AxiosInstance } from 'axios';

interface InstagramUser {
  id: string;
  username: string;
  account_type?: string;
  media_count?: number;
}

interface InstagramMedia {
  id: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url: string;
  permalink: string;
  caption?: string;
  timestamp: string;
  username?: string;
  thumbnail_url?: string;
  children?: {
    data: Array<{
      id: string;
      media_type: string;
      media_url: string;
    }>;
  };
}

interface InstagramInsights {
  name: string;
  period: string;
  values: Array<{
    value: number;
    end_time?: string;
  }>;
  title?: string;
  description?: string;
  id: string;
}

interface MediaInsights {
  impressions?: number;
  reach?: number;
  engagement?: number;
  likes?: number;
  comments?: number;
  saved?: number;
  shares?: number;
  video_views?: number;
}

class InstagramAPIService {
  private axiosInstance: AxiosInstance;
  private accessToken: string;
  private apiVersion: string = 'v18.0';
  private baseURL: string = 'https://graph.instagram.com';

  constructor() {
    this.accessToken = import.meta.env.VITE_INSTAGRAM_ACCESS_TOKEN || '';

    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      params: {
        access_token: this.accessToken
      }
    });
  }

  // Get User Profile
  async getUserProfile(userId?: string): Promise<InstagramUser> {
    try {
      const endpoint = userId ? `/${this.apiVersion}/${userId}` : `/${this.apiVersion}/me`;
      const response = await this.axiosInstance.get(endpoint, {
        params: {
          fields: 'id,username,account_type,media_count',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching Instagram user profile:', error);
      throw error;
    }
  }

  // Get User Media
  async getUserMedia(userId?: string, limit: number = 25): Promise<InstagramMedia[]> {
    try {
      const user = userId || 'me';
      const response = await this.axiosInstance.get(`/${this.apiVersion}/${user}/media`, {
        params: {
          fields: 'id,media_type,media_url,permalink,caption,timestamp,username,thumbnail_url,children{id,media_type,media_url}',
          limit,
          access_token: this.accessToken
        }
      });
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching Instagram media:', error);
      throw error;
    }
  }

  // Get Media Details
  async getMediaDetails(mediaId: string): Promise<InstagramMedia> {
    try {
      const response = await this.axiosInstance.get(`/${this.apiVersion}/${mediaId}`, {
        params: {
          fields: 'id,media_type,media_url,permalink,caption,timestamp,username,thumbnail_url,children{id,media_type,media_url}',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching media details:', error);
      throw error;
    }
  }

  // Get Media Insights
  async getMediaInsights(mediaId: string): Promise<MediaInsights> {
    try {
      const metrics = 'impressions,reach,engagement,likes,comments,saved,shares';
      const videoMetrics = 'video_views';

      // First get media details to check if it's a video
      const media = await this.getMediaDetails(mediaId);
      const isVideo = media.media_type === 'VIDEO';

      const response = await this.axiosInstance.get(`/${this.apiVersion}/${mediaId}/insights`, {
        params: {
          metric: isVideo ? `${metrics},${videoMetrics}` : metrics,
          access_token: this.accessToken
        }
      });

      const insights: MediaInsights = {};

      if (response.data.data) {
        response.data.data.forEach((insight: InstagramInsights) => {
          const value = insight.values[0]?.value || 0;
          insights[insight.name as keyof MediaInsights] = value;
        });
      }

      return insights;
    } catch (error) {
      console.error('Error fetching media insights:', error);
      throw error;
    }
  }

  // Get User Insights
  async getUserInsights(period: 'day' | 'week' | 'days_28' = 'day'): Promise<any> {
    try {
      const metrics = 'impressions,reach,profile_views,follower_count';

      const response = await this.axiosInstance.get(`/${this.apiVersion}/me/insights`, {
        params: {
          metric: metrics,
          period,
          access_token: this.accessToken
        }
      });

      const insights: any = {};

      if (response.data.data) {
        response.data.data.forEach((insight: InstagramInsights) => {
          insights[insight.name] = {
            value: insight.values[0]?.value || 0,
            period: insight.period
          };
        });
      }

      return insights;
    } catch (error) {
      console.error('Error fetching user insights:', error);
      throw error;
    }
  }

  // Search Hashtags
  async searchHashtags(query: string): Promise<any> {
    try {
      const response = await this.axiosInstance.get(`/${this.apiVersion}/ig_hashtag_search`, {
        params: {
          q: query,
          access_token: this.accessToken
        }
      });
      return response.data.data || [];
    } catch (error) {
      console.error('Error searching hashtags:', error);
      throw error;
    }
  }

  // Get Hashtag Media
  async getHashtagMedia(hashtagId: string, limit: number = 25): Promise<any> {
    try {
      const response = await this.axiosInstance.get(`/${this.apiVersion}/${hashtagId}/recent_media`, {
        params: {
          fields: 'id,media_type,media_url,permalink,caption,timestamp',
          limit,
          access_token: this.accessToken
        }
      });
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching hashtag media:', error);
      throw error;
    }
  }

  // Analyze Post Performance
  async analyzePostPerformance(mediaId: string): Promise<any> {
    try {
      const [media, insights] = await Promise.all([
        this.getMediaDetails(mediaId),
        this.getMediaInsights(mediaId)
      ]);

      // Calculate engagement rate
      const totalEngagement = (insights.likes || 0) + (insights.comments || 0) + (insights.saved || 0);
      const engagementRate = insights.reach ? (totalEngagement / insights.reach) * 100 : 0;

      // Extract hashtags from caption
      const hashtags = media.caption ?
        media.caption.match(/#\w+/g) || [] : [];

      // Calculate performance score
      const performanceScore = this.calculatePerformanceScore(insights);

      return {
        media,
        insights,
        analysis: {
          engagementRate: engagementRate.toFixed(2),
          performanceScore,
          hashtags,
          mediaType: media.media_type,
          timestamp: media.timestamp,
          recommendations: this.generateRecommendations(insights, engagementRate)
        }
      };
    } catch (error) {
      console.error('Error analyzing post performance:', error);
      throw error;
    }
  }

  // Calculate Performance Score
  private calculatePerformanceScore(insights: MediaInsights): string {
    const weights = {
      impressions: 0.2,
      reach: 0.2,
      engagement: 0.25,
      likes: 0.15,
      comments: 0.1,
      saved: 0.1
    };

    let score = 0;
    let maxScore = 0;

    Object.entries(weights).forEach(([metric, weight]) => {
      const value = insights[metric as keyof MediaInsights] || 0;
      if (typeof value === 'number') {
        score += Math.min(value / 100, 1) * weight;
        maxScore += weight;
      }
    });

    const finalScore = (score / maxScore) * 100;

    if (finalScore >= 80) return 'Excellent';
    if (finalScore >= 60) return 'Good';
    if (finalScore >= 40) return 'Average';
    if (finalScore >= 20) return 'Below Average';
    return 'Poor';
  }

  // Generate Recommendations
  private generateRecommendations(insights: MediaInsights, engagementRate: number): string[] {
    const recommendations: string[] = [];

    if (engagementRate < 2) {
      recommendations.push('Consider improving your caption and hashtag strategy to boost engagement');
    }

    if (insights.reach && insights.impressions) {
      const reachToImpressionRatio = insights.reach / insights.impressions;
      if (reachToImpressionRatio < 0.5) {
        recommendations.push('Your content is getting good impressions but low reach. Consider posting at different times');
      }
    }

    if (insights.comments && insights.likes) {
      const commentToLikeRatio = insights.comments / insights.likes;
      if (commentToLikeRatio < 0.01) {
        recommendations.push('Encourage more comments by asking questions in your captions');
      }
    }

    if (insights.saved && insights.likes) {
      const savedToLikeRatio = insights.saved / insights.likes;
      if (savedToLikeRatio > 0.1) {
        recommendations.push('Great save rate! This content type resonates well with your audience');
      }
    }

    if (recommendations.length === 0) {
      recommendations.push('Your content is performing well! Keep up the good work');
    }

    return recommendations;
  }

  // Get Recent Posts Analytics
  async getRecentPostsAnalytics(limit: number = 10): Promise<any> {
    try {
      const media = await this.getUserMedia(undefined, limit);

      const analytics = await Promise.all(
        media.map(async (post) => {
          try {
            const insights = await this.getMediaInsights(post.id);
            return {
              id: post.id,
              type: post.media_type,
              caption: post.caption?.substring(0, 100),
              timestamp: post.timestamp,
              permalink: post.permalink,
              insights
            };
          } catch (error) {
            console.error(`Error getting insights for post ${post.id}:`, error);
            return null;
          }
        })
      );

      const validAnalytics = analytics.filter(Boolean);

      // Calculate averages
      const averages = {
        impressions: 0,
        reach: 0,
        engagement: 0,
        likes: 0,
        comments: 0,
        saved: 0
      };

      validAnalytics.forEach(post => {
        if (post?.insights) {
          Object.keys(averages).forEach(key => {
            averages[key as keyof typeof averages] += post.insights[key as keyof MediaInsights] || 0;
          });
        }
      });

      Object.keys(averages).forEach(key => {
        averages[key as keyof typeof averages] /= validAnalytics.length || 1;
      });

      return {
        posts: validAnalytics,
        summary: {
          totalPosts: validAnalytics.length,
          averages,
          bestPerforming: this.findBestPerforming(validAnalytics),
          worstPerforming: this.findWorstPerforming(validAnalytics)
        }
      };
    } catch (error) {
      console.error('Error getting recent posts analytics:', error);
      throw error;
    }
  }

  // Find Best Performing Post
  private findBestPerforming(posts: any[]): any {
    if (!posts.length) return null;

    return posts.reduce((best, current) => {
      const currentEngagement = (current.insights?.engagement || 0);
      const bestEngagement = (best.insights?.engagement || 0);
      return currentEngagement > bestEngagement ? current : best;
    });
  }

  // Find Worst Performing Post
  private findWorstPerforming(posts: any[]): any {
    if (!posts.length) return null;

    return posts.reduce((worst, current) => {
      const currentEngagement = (current.insights?.engagement || 0);
      const worstEngagement = (worst.insights?.engagement || Infinity);
      return currentEngagement < worstEngagement ? current : worst;
    });
  }

  // Validate Access Token
  async validateAccessToken(): Promise<boolean> {
    try {
      if (!this.accessToken) {
        return false;
      }

      await this.getUserProfile();
      return true;
    } catch (error) {
      console.error('Invalid Instagram access token:', error);
      return false;
    }
  }

  // Refresh Long-Lived Token
  async refreshAccessToken(): Promise<string | null> {
    try {
      const response = await axios.get(`https://graph.instagram.com/refresh_access_token`, {
        params: {
          grant_type: 'ig_refresh_token',
          access_token: this.accessToken
        }
      });

      if (response.data.access_token) {
        this.accessToken = response.data.access_token;
        return response.data.access_token;
      }

      return null;
    } catch (error) {
      console.error('Error refreshing Instagram access token:', error);
      return null;
    }
  }
}

// Export singleton instance
export const instagramApiService = new InstagramAPIService();

// Export class for testing
export default InstagramAPIService;