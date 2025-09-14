import { youtube_v3 } from '@googleapis/youtube';
import axios from 'axios';

class YouTubeAPIService {
  private youtube: youtube_v3.Youtube;
  private apiKey: string;

  constructor() {
    this.apiKey = import.meta.env.VITE_YOUTUBE_API_KEY || '';
    this.youtube = new youtube_v3.Youtube({
      auth: this.apiKey
    });
  }

  // Channel Analytics
  async getChannelStats(channelId: string) {
    try {
      const response = await this.youtube.channels.list({
        part: ['statistics', 'snippet', 'contentDetails'],
        id: [channelId]
      });

      if (!response.data.items || response.data.items.length === 0) {
        throw new Error('Channel not found');
      }

      const channel = response.data.items[0];
      return {
        id: channel.id,
        title: channel.snippet?.title,
        description: channel.snippet?.description,
        thumbnail: channel.snippet?.thumbnails?.high?.url,
        statistics: {
          viewCount: parseInt(channel.statistics?.viewCount || '0'),
          subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
          videoCount: parseInt(channel.statistics?.videoCount || '0')
        },
        uploadsPlaylistId: channel.contentDetails?.relatedPlaylists?.uploads
      };
    } catch (error) {
      console.error('Error fetching channel stats:', error);
      throw error;
    }
  }

  // Video Statistics
  async getVideoStats(videoId: string) {
    try {
      const response = await this.youtube.videos.list({
        part: ['statistics', 'snippet', 'contentDetails'],
        id: [videoId]
      });

      if (!response.data.items || response.data.items.length === 0) {
        throw new Error('Video not found');
      }

      const video = response.data.items[0];
      return {
        id: video.id,
        title: video.snippet?.title,
        description: video.snippet?.description,
        thumbnail: video.snippet?.thumbnails?.high?.url,
        publishedAt: video.snippet?.publishedAt,
        duration: video.contentDetails?.duration,
        statistics: {
          viewCount: parseInt(video.statistics?.viewCount || '0'),
          likeCount: parseInt(video.statistics?.likeCount || '0'),
          commentCount: parseInt(video.statistics?.commentCount || '0')
        },
        tags: video.snippet?.tags || []
      };
    } catch (error) {
      console.error('Error fetching video stats:', error);
      throw error;
    }
  }

  // Search Videos
  async searchVideos(query: string, maxResults: number = 10) {
    try {
      const response = await this.youtube.search.list({
        part: ['snippet'],
        q: query,
        type: ['video'],
        maxResults,
        order: 'relevance'
      });

      return response.data.items?.map(item => ({
        videoId: item.id?.videoId,
        title: item.snippet?.title,
        description: item.snippet?.description,
        thumbnail: item.snippet?.thumbnails?.high?.url,
        channelId: item.snippet?.channelId,
        channelTitle: item.snippet?.channelTitle,
        publishedAt: item.snippet?.publishedAt
      })) || [];
    } catch (error) {
      console.error('Error searching videos:', error);
      throw error;
    }
  }

  // Get Trending Videos
  async getTrendingVideos(regionCode: string = 'US', categoryId?: string) {
    try {
      const params: any = {
        part: ['snippet', 'statistics'],
        chart: 'mostPopular',
        regionCode,
        maxResults: 25
      };

      if (categoryId) {
        params.videoCategoryId = categoryId;
      }

      const response = await this.youtube.videos.list(params);

      return response.data.items?.map(video => ({
        id: video.id,
        title: video.snippet?.title,
        description: video.snippet?.description,
        thumbnail: video.snippet?.thumbnails?.high?.url,
        channelId: video.snippet?.channelId,
        channelTitle: video.snippet?.channelTitle,
        publishedAt: video.snippet?.publishedAt,
        statistics: {
          viewCount: parseInt(video.statistics?.viewCount || '0'),
          likeCount: parseInt(video.statistics?.likeCount || '0'),
          commentCount: parseInt(video.statistics?.commentCount || '0')
        },
        tags: video.snippet?.tags || []
      })) || [];
    } catch (error) {
      console.error('Error fetching trending videos:', error);
      throw error;
    }
  }

  // Get Video Comments
  async getVideoComments(videoId: string, maxResults: number = 20) {
    try {
      const response = await this.youtube.commentThreads.list({
        part: ['snippet'],
        videoId,
        maxResults,
        order: 'relevance'
      });

      return response.data.items?.map(item => ({
        id: item.id,
        text: item.snippet?.topLevelComment?.snippet?.textDisplay,
        author: item.snippet?.topLevelComment?.snippet?.authorDisplayName,
        authorChannelUrl: item.snippet?.topLevelComment?.snippet?.authorChannelUrl,
        likeCount: item.snippet?.topLevelComment?.snippet?.likeCount,
        publishedAt: item.snippet?.topLevelComment?.snippet?.publishedAt,
        updatedAt: item.snippet?.topLevelComment?.snippet?.updatedAt,
        replyCount: item.snippet?.totalReplyCount
      })) || [];
    } catch (error) {
      console.error('Error fetching video comments:', error);
      throw error;
    }
  }

  // Get Channel Videos
  async getChannelVideos(channelId: string, maxResults: number = 20) {
    try {
      // First, get the uploads playlist ID
      const channelData = await this.getChannelStats(channelId);
      const uploadsPlaylistId = channelData.uploadsPlaylistId;

      if (!uploadsPlaylistId) {
        throw new Error('Uploads playlist not found');
      }

      // Get videos from the uploads playlist
      const response = await this.youtube.playlistItems.list({
        part: ['snippet', 'contentDetails'],
        playlistId: uploadsPlaylistId,
        maxResults
      });

      const videoIds = response.data.items?.map(item => item.contentDetails?.videoId).filter(Boolean) as string[];

      if (videoIds.length === 0) {
        return [];
      }

      // Get detailed stats for each video
      const videosResponse = await this.youtube.videos.list({
        part: ['statistics', 'snippet', 'contentDetails'],
        id: videoIds
      });

      return videosResponse.data.items?.map(video => ({
        id: video.id,
        title: video.snippet?.title,
        description: video.snippet?.description,
        thumbnail: video.snippet?.thumbnails?.high?.url,
        publishedAt: video.snippet?.publishedAt,
        duration: video.contentDetails?.duration,
        statistics: {
          viewCount: parseInt(video.statistics?.viewCount || '0'),
          likeCount: parseInt(video.statistics?.likeCount || '0'),
          commentCount: parseInt(video.statistics?.commentCount || '0')
        },
        tags: video.snippet?.tags || []
      })) || [];
    } catch (error) {
      console.error('Error fetching channel videos:', error);
      throw error;
    }
  }

  // Analyze Video Performance
  async analyzeVideoPerformance(videoId: string) {
    try {
      const videoStats = await this.getVideoStats(videoId);
      const comments = await this.getVideoComments(videoId, 100);

      // Calculate engagement rate
      const engagementRate = videoStats.statistics.viewCount > 0
        ? ((videoStats.statistics.likeCount + videoStats.statistics.commentCount) / videoStats.statistics.viewCount) * 100
        : 0;

      // Analyze comments sentiment (basic)
      const positiveKeywords = ['love', 'great', 'amazing', 'awesome', 'excellent', 'best', 'good', 'like'];
      const negativeKeywords = ['hate', 'bad', 'terrible', 'awful', 'worst', 'dislike', 'poor'];

      let positiveCount = 0;
      let negativeCount = 0;

      comments.forEach(comment => {
        const text = comment.text?.toLowerCase() || '';
        if (positiveKeywords.some(keyword => text.includes(keyword))) {
          positiveCount++;
        }
        if (negativeKeywords.some(keyword => text.includes(keyword))) {
          negativeCount++;
        }
      });

      const sentimentScore = comments.length > 0
        ? (positiveCount - negativeCount) / comments.length
        : 0;

      return {
        video: videoStats,
        performance: {
          engagementRate: engagementRate.toFixed(2),
          likeToViewRatio: (videoStats.statistics.likeCount / videoStats.statistics.viewCount * 100).toFixed(2),
          commentToViewRatio: (videoStats.statistics.commentCount / videoStats.statistics.viewCount * 100).toFixed(2),
          averageCommentsPerThousandViews: (videoStats.statistics.commentCount / videoStats.statistics.viewCount * 1000).toFixed(1)
        },
        sentiment: {
          score: sentimentScore.toFixed(2),
          positive: positiveCount,
          negative: negativeCount,
          neutral: comments.length - positiveCount - negativeCount
        },
        topComments: comments.slice(0, 5)
      };
    } catch (error) {
      console.error('Error analyzing video performance:', error);
      throw error;
    }
  }

  // Search channels
  async searchChannels(query: string, maxResults: number = 10) {
    try {
      const response = await this.youtube.search.list({
        part: ['snippet'],
        q: query,
        type: ['channel'],
        maxResults
      });

      const channelIds = response.data.items?.map(item => item.id?.channelId).filter(Boolean) as string[];

      if (channelIds.length === 0) {
        return [];
      }

      // Get detailed stats for each channel
      const channelsResponse = await this.youtube.channels.list({
        part: ['statistics', 'snippet'],
        id: channelIds
      });

      return channelsResponse.data.items?.map(channel => ({
        id: channel.id,
        title: channel.snippet?.title,
        description: channel.snippet?.description,
        thumbnail: channel.snippet?.thumbnails?.high?.url,
        statistics: {
          viewCount: parseInt(channel.statistics?.viewCount || '0'),
          subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
          videoCount: parseInt(channel.statistics?.videoCount || '0')
        }
      })) || [];
    } catch (error) {
      console.error('Error searching channels:', error);
      throw error;
    }
  }

  // Get video categories
  async getVideoCategories(regionCode: string = 'US') {
    try {
      const response = await this.youtube.videoCategories.list({
        part: ['snippet'],
        regionCode
      });

      return response.data.items?.map(category => ({
        id: category.id,
        title: category.snippet?.title,
        assignable: category.snippet?.assignable
      })) || [];
    } catch (error) {
      console.error('Error fetching video categories:', error);
      throw error;
    }
  }

  // Validate API Key
  async validateApiKey(): Promise<boolean> {
    try {
      if (!this.apiKey) {
        return false;
      }

      // Try a simple API call to validate the key
      await this.youtube.videoCategories.list({
        part: ['snippet'],
        regionCode: 'US'
      });

      return true;
    } catch (error) {
      console.error('Invalid YouTube API key:', error);
      return false;
    }
  }
}

// Export singleton instance
export const youtubeApiService = new YouTubeAPIService();

// Export class for testing
export default YouTubeAPIService;