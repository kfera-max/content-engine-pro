import { TwitterApi, TwitterApiReadOnly } from 'twitter-api-v2';

interface TwitterUser {
  id: string;
  name: string;
  username: string;
  description?: string;
  profile_image_url?: string;
  public_metrics?: {
    followers_count: number;
    following_count: number;
    tweet_count: number;
    listed_count: number;
  };
  verified?: boolean;
  created_at?: string;
}

interface Tweet {
  id: string;
  text: string;
  created_at?: string;
  author_id?: string;
  conversation_id?: string;
  public_metrics?: {
    retweet_count: number;
    reply_count: number;
    like_count: number;
    quote_count: number;
    impression_count?: number;
  };
  entities?: {
    hashtags?: Array<{ start: number; end: number; tag: string }>;
    mentions?: Array<{ start: number; end: number; username: string }>;
    urls?: Array<{ start: number; end: number; url: string; expanded_url: string }>;
  };
  attachments?: {
    media_keys?: string[];
  };
}

interface TwitterAnalytics {
  engagement_rate: number;
  average_likes: number;
  average_retweets: number;
  average_replies: number;
  total_impressions: number;
  best_performing_tweet?: Tweet;
  worst_performing_tweet?: Tweet;
  most_used_hashtags: Array<{ tag: string; count: number }>;
  posting_frequency: {
    tweets_per_day: number;
    most_active_hour: number;
  };
}

class TwitterAPIService {
  private client: TwitterApi | null = null;
  private readOnlyClient: TwitterApiReadOnly | null = null;
  private bearerToken: string;

  constructor() {
    this.bearerToken = import.meta.env.VITE_TWITTER_BEARER_TOKEN || '';
    this.initializeClient();
  }

  private initializeClient() {
    if (this.bearerToken) {
      this.client = new TwitterApi(this.bearerToken);
      this.readOnlyClient = this.client.readOnly;
    }
  }

  // Get User by Username
  async getUserByUsername(username: string): Promise<TwitterUser | null> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const user = await this.readOnlyClient.v2.userByUsername(username, {
        'user.fields': ['created_at', 'description', 'public_metrics', 'profile_image_url', 'verified']
      });

      return user.data || null;
    } catch (error) {
      console.error('Error fetching Twitter user:', error);
      throw error;
    }
  }

  // Get User by ID
  async getUserById(userId: string): Promise<TwitterUser | null> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const user = await this.readOnlyClient.v2.user(userId, {
        'user.fields': ['created_at', 'description', 'public_metrics', 'profile_image_url', 'verified']
      });

      return user.data || null;
    } catch (error) {
      console.error('Error fetching Twitter user by ID:', error);
      throw error;
    }
  }

  // Get User Timeline
  async getUserTweets(userId: string, maxResults: number = 100): Promise<Tweet[]> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const tweets = await this.readOnlyClient.v2.userTimeline(userId, {
        max_results: Math.min(maxResults, 100),
        'tweet.fields': ['created_at', 'public_metrics', 'entities', 'conversation_id', 'attachments'],
        exclude: ['retweets', 'replies']
      });

      return tweets.data.data || [];
    } catch (error) {
      console.error('Error fetching user tweets:', error);
      throw error;
    }
  }

  // Search Tweets
  async searchTweets(query: string, maxResults: number = 100): Promise<Tweet[]> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const tweets = await this.readOnlyClient.v2.search(query, {
        max_results: Math.min(maxResults, 100),
        'tweet.fields': ['created_at', 'public_metrics', 'entities', 'author_id', 'conversation_id']
      });

      return tweets.data.data || [];
    } catch (error) {
      console.error('Error searching tweets:', error);
      throw error;
    }
  }

  // Get Tweet by ID
  async getTweet(tweetId: string): Promise<Tweet | null> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const tweet = await this.readOnlyClient.v2.singleTweet(tweetId, {
        'tweet.fields': ['created_at', 'public_metrics', 'entities', 'author_id', 'conversation_id', 'attachments'],
        'media.fields': ['url', 'preview_image_url', 'public_metrics']
      });

      return tweet.data || null;
    } catch (error) {
      console.error('Error fetching tweet:', error);
      throw error;
    }
  }

  // Get Tweet Replies
  async getTweetReplies(conversationId: string, maxResults: number = 50): Promise<Tweet[]> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const query = `conversation_id:${conversationId}`;
      const replies = await this.readOnlyClient.v2.search(query, {
        max_results: Math.min(maxResults, 100),
        'tweet.fields': ['created_at', 'public_metrics', 'entities', 'author_id', 'in_reply_to_user_id']
      });

      return replies.data.data || [];
    } catch (error) {
      console.error('Error fetching tweet replies:', error);
      throw error;
    }
  }

  // Analyze User Performance
  async analyzeUserPerformance(username: string, tweetCount: number = 100): Promise<TwitterAnalytics> {
    try {
      const user = await this.getUserByUsername(username);
      if (!user) {
        throw new Error('User not found');
      }

      const tweets = await this.getUserTweets(user.id, tweetCount);

      // Calculate metrics
      let totalLikes = 0;
      let totalRetweets = 0;
      let totalReplies = 0;
      let totalImpressions = 0;
      let bestEngagement = 0;
      let worstEngagement = Infinity;
      let bestTweet: Tweet | undefined;
      let worstTweet: Tweet | undefined;

      const hashtagCounts: { [key: string]: number } = {};
      const hourCounts: { [key: number]: number } = {};

      tweets.forEach(tweet => {
        const metrics = tweet.public_metrics;
        if (metrics) {
          totalLikes += metrics.like_count;
          totalRetweets += metrics.retweet_count;
          totalReplies += metrics.reply_count;
          totalImpressions += metrics.impression_count || 0;

          const engagement = metrics.like_count + metrics.retweet_count + metrics.reply_count;

          if (engagement > bestEngagement) {
            bestEngagement = engagement;
            bestTweet = tweet;
          }

          if (engagement < worstEngagement) {
            worstEngagement = engagement;
            worstTweet = tweet;
          }
        }

        // Count hashtags
        tweet.entities?.hashtags?.forEach(hashtag => {
          hashtagCounts[hashtag.tag] = (hashtagCounts[hashtag.tag] || 0) + 1;
        });

        // Count posting hours
        if (tweet.created_at) {
          const hour = new Date(tweet.created_at).getHours();
          hourCounts[hour] = (hourCounts[hour] || 0) + 1;
        }
      });

      const tweetCountAnalyzed = tweets.length || 1;

      // Sort hashtags by count
      const sortedHashtags = Object.entries(hashtagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag, count]) => ({ tag, count }));

      // Find most active hour
      const mostActiveHour = Object.entries(hourCounts)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 0;

      // Calculate posting frequency
      if (tweets.length > 0) {
        const oldestTweet = tweets[tweets.length - 1];
        const newestTweet = tweets[0];
        if (oldestTweet.created_at && newestTweet.created_at) {
          const daysDiff = Math.ceil(
            (new Date(newestTweet.created_at).getTime() - new Date(oldestTweet.created_at).getTime())
            / (1000 * 60 * 60 * 24)
          );
          const tweetsPerDay = tweets.length / (daysDiff || 1);

          return {
            engagement_rate: ((totalLikes + totalRetweets + totalReplies) / (totalImpressions || 1)) * 100,
            average_likes: totalLikes / tweetCountAnalyzed,
            average_retweets: totalRetweets / tweetCountAnalyzed,
            average_replies: totalReplies / tweetCountAnalyzed,
            total_impressions: totalImpressions,
            best_performing_tweet: bestTweet,
            worst_performing_tweet: worstTweet,
            most_used_hashtags: sortedHashtags,
            posting_frequency: {
              tweets_per_day: tweetsPerDay,
              most_active_hour: parseInt(mostActiveHour.toString())
            }
          };
        }
      }

      return {
        engagement_rate: 0,
        average_likes: totalLikes / tweetCountAnalyzed,
        average_retweets: totalRetweets / tweetCountAnalyzed,
        average_replies: totalReplies / tweetCountAnalyzed,
        total_impressions: totalImpressions,
        best_performing_tweet: bestTweet,
        worst_performing_tweet: worstTweet,
        most_used_hashtags: sortedHashtags,
        posting_frequency: {
          tweets_per_day: 0,
          most_active_hour: 0
        }
      };
    } catch (error) {
      console.error('Error analyzing user performance:', error);
      throw error;
    }
  }

  // Get Trending Topics
  async getTrendingTopics(woeid: number = 1): Promise<any[]> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      // Note: Twitter API v2 doesn't have direct trending topics endpoint
      // You would need to use v1.1 or implement your own trending analysis
      // This is a placeholder for the functionality

      return [];
    } catch (error) {
      console.error('Error fetching trending topics:', error);
      throw error;
    }
  }

  // Analyze Tweet Performance
  async analyzeTweetPerformance(tweetId: string): Promise<any> {
    try {
      const tweet = await this.getTweet(tweetId);
      if (!tweet) {
        throw new Error('Tweet not found');
      }

      const replies = tweet.conversation_id ?
        await this.getTweetReplies(tweet.conversation_id, 100) : [];

      const metrics = tweet.public_metrics || {
        like_count: 0,
        retweet_count: 0,
        reply_count: 0,
        quote_count: 0
      };

      const totalEngagement = metrics.like_count + metrics.retweet_count +
        metrics.reply_count + metrics.quote_count;

      const engagementRate = metrics.impression_count ?
        (totalEngagement / metrics.impression_count) * 100 : 0;

      // Analyze reply sentiment (basic)
      const positiveSentiment = replies.filter(reply =>
        reply.text.match(/good|great|awesome|love|amazing|excellent/i)
      ).length;

      const negativeSentiment = replies.filter(reply =>
        reply.text.match(/bad|terrible|awful|hate|worst|disappointed/i)
      ).length;

      return {
        tweet,
        performance: {
          total_engagement: totalEngagement,
          engagement_rate: engagementRate.toFixed(2),
          like_to_retweet_ratio: metrics.retweet_count ?
            (metrics.like_count / metrics.retweet_count).toFixed(2) : 'N/A',
          reply_rate: metrics.impression_count ?
            (metrics.reply_count / metrics.impression_count * 100).toFixed(2) : 0
        },
        sentiment: {
          total_replies: replies.length,
          positive: positiveSentiment,
          negative: negativeSentiment,
          neutral: replies.length - positiveSentiment - negativeSentiment,
          sentiment_score: replies.length ?
            ((positiveSentiment - negativeSentiment) / replies.length).toFixed(2) : 0
        },
        hashtags: tweet.entities?.hashtags?.map(h => h.tag) || [],
        mentions: tweet.entities?.mentions?.map(m => m.username) || []
      };
    } catch (error) {
      console.error('Error analyzing tweet performance:', error);
      throw error;
    }
  }

  // Search Users
  async searchUsers(query: string, maxResults: number = 10): Promise<TwitterUser[]> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      // Note: Twitter API v2 doesn't have a direct user search endpoint
      // You would need to use other methods or v1.1 API
      // This is a placeholder

      return [];
    } catch (error) {
      console.error('Error searching users:', error);
      throw error;
    }
  }

  // Get Followers
  async getFollowers(userId: string, maxResults: number = 100): Promise<TwitterUser[]> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const followers = await this.readOnlyClient.v2.followers(userId, {
        max_results: Math.min(maxResults, 1000),
        'user.fields': ['created_at', 'description', 'public_metrics', 'profile_image_url', 'verified']
      });

      return followers.data || [];
    } catch (error) {
      console.error('Error fetching followers:', error);
      throw error;
    }
  }

  // Get Following
  async getFollowing(userId: string, maxResults: number = 100): Promise<TwitterUser[]> {
    try {
      if (!this.readOnlyClient) {
        throw new Error('Twitter client not initialized');
      }

      const following = await this.readOnlyClient.v2.following(userId, {
        max_results: Math.min(maxResults, 1000),
        'user.fields': ['created_at', 'description', 'public_metrics', 'profile_image_url', 'verified']
      });

      return following.data || [];
    } catch (error) {
      console.error('Error fetching following:', error);
      throw error;
    }
  }

  // Validate Bearer Token
  async validateBearerToken(): Promise<boolean> {
    try {
      if (!this.bearerToken || !this.readOnlyClient) {
        return false;
      }

      // Try a simple API call to validate the token
      await this.readOnlyClient.v2.me();
      return true;
    } catch (error) {
      console.error('Invalid Twitter bearer token:', error);
      return false;
    }
  }

  // Generate Content Recommendations
  generateContentRecommendations(analytics: TwitterAnalytics): string[] {
    const recommendations: string[] = [];

    // Engagement rate recommendations
    if (analytics.engagement_rate < 1) {
      recommendations.push('Consider using more engaging content formats like polls, questions, or threads');
    }

    // Hashtag recommendations
    if (analytics.most_used_hashtags.length < 3) {
      recommendations.push('Use more relevant hashtags to increase discoverability (3-5 per tweet)');
    }

    // Posting frequency
    if (analytics.posting_frequency.tweets_per_day < 1) {
      recommendations.push('Increase posting frequency to at least 1-3 tweets per day for better visibility');
    } else if (analytics.posting_frequency.tweets_per_day > 10) {
      recommendations.push('Consider reducing posting frequency to avoid overwhelming followers');
    }

    // Timing recommendations
    recommendations.push(`Your most active hour is ${analytics.posting_frequency.most_active_hour}:00. Schedule important tweets around this time`);

    // Performance-based recommendations
    if (analytics.best_performing_tweet) {
      recommendations.push('Analyze your best performing tweet to understand what resonates with your audience');
    }

    if (analytics.average_replies < analytics.average_likes * 0.05) {
      recommendations.push('Encourage more conversations by asking questions or creating discussion threads');
    }

    return recommendations;
  }
}

// Export singleton instance
export const twitterApiService = new TwitterAPIService();

// Export class for testing
export default TwitterAPIService;