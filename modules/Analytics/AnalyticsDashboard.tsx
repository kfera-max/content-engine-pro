import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import { supabase } from '../../services/supabase/client';
import { youtubeApiService } from '../../services/external/youtubeApi';
import { instagramApiService } from '../../services/external/instagramApi';
import { twitterApiService } from '../../services/external/twitterApi';
import { linkedInApiService } from '../../services/external/linkedinApi';
import { wordpressApiService } from '../../services/external/wordpressApi';

interface DashboardMetrics {
  totalContent: number;
  totalEngagement: number;
  averageEngagementRate: number;
  totalReach: number;
  contentPerformance: any[];
  platformDistribution: any[];
  engagementTrend: any[];
  topPerformingContent: any[];
  audienceGrowth: any[];
  contentCalendar: any[];
}

interface PlatformMetrics {
  youtube?: {
    subscribers: number;
    views: number;
    videos: number;
    engagement: number;
  };
  instagram?: {
    followers: number;
    posts: number;
    engagement: number;
    reach: number;
  };
  twitter?: {
    followers: number;
    tweets: number;
    engagement: number;
    impressions: number;
  };
  linkedin?: {
    connections: number;
    posts: number;
    engagement: number;
    views: number;
  };
  wordpress?: {
    posts: number;
    categories: number;
    tags: number;
    authors: number;
  };
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

const AnalyticsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalContent: 0,
    totalEngagement: 0,
    averageEngagementRate: 0,
    totalReach: 0,
    contentPerformance: [],
    platformDistribution: [],
    engagementTrend: [],
    topPerformingContent: [],
    audienceGrowth: [],
    contentCalendar: []
  });

  const [platformMetrics, setPlatformMetrics] = useState<PlatformMetrics>({});
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [loading, setLoading] = useState(true);
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | 'youtube' | 'instagram' | 'twitter' | 'linkedin' | 'wordpress'>('all');

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, selectedPlatform]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // Fetch data from database
      const [dbMetrics, externalMetrics] = await Promise.all([
        fetchDatabaseMetrics(),
        fetchExternalPlatformMetrics()
      ]);

      // Combine and process metrics
      const combinedMetrics = processMetrics(dbMetrics, externalMetrics);
      setMetrics(combinedMetrics);
      setPlatformMetrics(externalMetrics);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDatabaseMetrics = async () => {
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    switch (dateRange) {
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }

    // Fetch content from database
    const { data: content, error } = await supabase
      .from('content')
      .select('*')
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString());

    if (error) throw error;

    return content || [];
  };

  const fetchExternalPlatformMetrics = async (): Promise<PlatformMetrics> => {
    const metrics: PlatformMetrics = {};

    // Fetch YouTube metrics
    try {
      if (await youtubeApiService.validateApiKey()) {
        // This would need actual channel ID from user settings
        // For demo, using placeholder
        metrics.youtube = {
          subscribers: 0,
          views: 0,
          videos: 0,
          engagement: 0
        };
      }
    } catch (error) {
      console.error('YouTube API error:', error);
    }

    // Fetch Instagram metrics
    try {
      if (await instagramApiService.validateAccessToken()) {
        const userProfile = await instagramApiService.getUserProfile();
        const recentPosts = await instagramApiService.getRecentPostsAnalytics(10);

        metrics.instagram = {
          followers: 0, // Would need business account API
          posts: userProfile.media_count || 0,
          engagement: recentPosts.summary?.averages?.engagement || 0,
          reach: recentPosts.summary?.averages?.reach || 0
        };
      }
    } catch (error) {
      console.error('Instagram API error:', error);
    }

    // Fetch Twitter metrics
    try {
      if (await twitterApiService.validateBearerToken()) {
        // Would need actual username from settings
        metrics.twitter = {
          followers: 0,
          tweets: 0,
          engagement: 0,
          impressions: 0
        };
      }
    } catch (error) {
      console.error('Twitter API error:', error);
    }

    // Fetch LinkedIn metrics
    try {
      if (await linkedInApiService.validateAccessToken()) {
        const analytics = await linkedInApiService.analyzeUserPerformance();

        metrics.linkedin = {
          connections: 0,
          posts: 0,
          engagement: analytics.engagementRate || 0,
          views: analytics.totalViews || 0
        };
      }
    } catch (error) {
      console.error('LinkedIn API error:', error);
    }

    // Fetch WordPress metrics
    try {
      if (await wordpressApiService.validateConnection()) {
        const analytics = await wordpressApiService.getSiteAnalytics();

        metrics.wordpress = {
          posts: analytics.totalPosts,
          categories: analytics.totalCategories,
          tags: analytics.totalTags,
          authors: analytics.authorStats.length
        };
      }
    } catch (error) {
      console.error('WordPress API error:', error);
    }

    return metrics;
  };

  const processMetrics = (dbContent: any[], platformMetrics: PlatformMetrics): DashboardMetrics => {
    // Calculate total content
    const totalContent = dbContent.length;

    // Calculate engagement metrics (mock data for demo)
    const totalEngagement = Math.floor(Math.random() * 10000);
    const totalReach = Math.floor(Math.random() * 50000);
    const averageEngagementRate = totalReach > 0 ? (totalEngagement / totalReach * 100) : 0;

    // Generate mock data for charts
    const contentPerformance = generateContentPerformance();
    const platformDistribution = generatePlatformDistribution(platformMetrics);
    const engagementTrend = generateEngagementTrend();
    const topPerformingContent = generateTopPerformingContent(dbContent);
    const audienceGrowth = generateAudienceGrowth();
    const contentCalendar = generateContentCalendar();

    return {
      totalContent,
      totalEngagement,
      averageEngagementRate,
      totalReach,
      contentPerformance,
      platformDistribution,
      engagementTrend,
      topPerformingContent,
      audienceGrowth,
      contentCalendar
    };
  };

  const generateContentPerformance = () => {
    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : dateRange === '90d' ? 90 : 365;
    const data = [];
    for (let i = 0; i < Math.min(days, 30); i++) {
      data.push({
        date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toLocaleDateString(),
        views: Math.floor(Math.random() * 1000),
        engagement: Math.floor(Math.random() * 100),
        shares: Math.floor(Math.random() * 50)
      });
    }
    return data.reverse();
  };

  const generatePlatformDistribution = (metrics: PlatformMetrics) => {
    const distribution = [];
    if (metrics.youtube) {
      distribution.push({ name: 'YouTube', value: 30, color: '#FF0000' });
    }
    if (metrics.instagram) {
      distribution.push({ name: 'Instagram', value: 25, color: '#E4405F' });
    }
    if (metrics.twitter) {
      distribution.push({ name: 'Twitter', value: 20, color: '#1DA1F2' });
    }
    if (metrics.linkedin) {
      distribution.push({ name: 'LinkedIn', value: 15, color: '#0077B5' });
    }
    if (metrics.wordpress) {
      distribution.push({ name: 'WordPress', value: 10, color: '#21759B' });
    }
    return distribution;
  };

  const generateEngagementTrend = () => {
    return [
      { month: 'Jan', likes: 400, comments: 240, shares: 100 },
      { month: 'Feb', likes: 300, comments: 139, shares: 80 },
      { month: 'Mar', likes: 200, comments: 380, shares: 120 },
      { month: 'Apr', likes: 278, comments: 390, shares: 150 },
      { month: 'May', likes: 189, comments: 480, shares: 180 },
      { month: 'Jun', likes: 239, comments: 380, shares: 200 }
    ];
  };

  const generateTopPerformingContent = (content: any[]) => {
    return content.slice(0, 5).map((item, index) => ({
      title: item.title || `Content ${index + 1}`,
      engagement: Math.floor(Math.random() * 1000),
      platform: ['YouTube', 'Instagram', 'Twitter', 'LinkedIn', 'WordPress'][Math.floor(Math.random() * 5)]
    }));
  };

  const generateAudienceGrowth = () => {
    return [
      { month: 'Jan', followers: 1000 },
      { month: 'Feb', followers: 1200 },
      { month: 'Mar', followers: 1100 },
      { month: 'Apr', followers: 1400 },
      { month: 'May', followers: 1800 },
      { month: 'Jun', followers: 2100 }
    ];
  };

  const generateContentCalendar = () => {
    const calendar = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      calendar.push({
        date: date.toLocaleDateString(),
        scheduled: Math.floor(Math.random() * 5),
        published: Math.floor(Math.random() * 3)
      });
    }
    return calendar;
  };

  const exportData = () => {
    const dataStr = JSON.stringify(metrics, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `analytics_${new Date().toISOString()}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
        <div className="flex gap-4">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="1y">Last Year</option>
          </select>
          <select
            value={selectedPlatform}
            onChange={(e) => setSelectedPlatform(e.target.value as any)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="all">All Platforms</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="twitter">Twitter</option>
            <option value="linkedin">LinkedIn</option>
            <option value="wordpress">WordPress</option>
          </select>
          <button
            onClick={exportData}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
          >
            Export Data
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Total Content</h3>
          <p className="text-2xl font-bold mt-2">{metrics.totalContent}</p>
          <p className="text-sm text-green-500 mt-1">+12% from last period</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Total Engagement</h3>
          <p className="text-2xl font-bold mt-2">{metrics.totalEngagement.toLocaleString()}</p>
          <p className="text-sm text-green-500 mt-1">+8% from last period</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Engagement Rate</h3>
          <p className="text-2xl font-bold mt-2">{metrics.averageEngagementRate.toFixed(2)}%</p>
          <p className="text-sm text-red-500 mt-1">-2% from last period</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Total Reach</h3>
          <p className="text-2xl font-bold mt-2">{metrics.totalReach.toLocaleString()}</p>
          <p className="text-sm text-green-500 mt-1">+15% from last period</p>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Content Performance */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Content Performance</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={metrics.contentPerformance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="views" stroke="#8884d8" />
              <Line type="monotone" dataKey="engagement" stroke="#82ca9d" />
              <Line type="monotone" dataKey="shares" stroke="#ffc658" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Platform Distribution */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Platform Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={metrics.platformDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {metrics.platformDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Engagement Trend */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Engagement Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={metrics.engagementTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="likes" stackId="1" stroke="#8884d8" fill="#8884d8" />
              <Area type="monotone" dataKey="comments" stackId="1" stroke="#82ca9d" fill="#82ca9d" />
              <Area type="monotone" dataKey="shares" stackId="1" stroke="#ffc658" fill="#ffc658" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Audience Growth */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Audience Growth</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={metrics.audienceGrowth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="followers" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Performing Content */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Top Performing Content</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Content
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Platform
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Engagement
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {metrics.topPerformingContent.map((content, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {content.title}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {content.platform}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {content.engagement.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Content Calendar */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Content Calendar</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={metrics.contentCalendar}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="scheduled" fill="#8884d8" />
            <Bar dataKey="published" fill="#82ca9d" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;