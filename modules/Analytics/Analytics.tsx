import { useState, useEffect } from 'react';
import { supabase, authenticatedFetch } from '@/lib/supabase';
import { useCurrentTenant } from '@/components/TenantSwitcher';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

interface AnalyticsData {
  pageViews: any[];
  events: any[];
  conversions: any[];
  userSessions: any[];
  topPages: any[];
  topReferrers: any[];
  deviceTypes: any[];
  summary: {
    totalPageViews: number;
    uniqueVisitors: number;
    avgSessionDuration: number;
    bounceRate: number;
    conversionRate: number;
  };
}

interface DateRange {
  from: Date;
  to: Date;
  label: string;
}

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: subDays(new Date(), 7),
    to: new Date(),
    label: 'Last 7 days'
  });
  const [activeTab, setActiveTab] = useState<'overview' | 'traffic' | 'behavior' | 'conversions'>('overview');
  const currentTenant = useCurrentTenant();

  useEffect(() => {
    if (currentTenant) {
      fetchAnalytics();
    }
  }, [currentTenant, dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tenant_id: currentTenant!,
        from: startOfDay(dateRange.from).toISOString(),
        to: endOfDay(dateRange.to).toISOString()
      });

      const response = await authenticatedFetch(`/api/modules/analytics/data?${params}`);
      const result = await response.json();

      if (result.error) {
        console.error('Failed to fetch analytics:', result.message);
        return;
      }

      setData(result);
    } catch (error) {
      console.error('Analytics fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const setPresetDateRange = (days: number, label: string) => {
    setDateRange({
      from: subDays(new Date(), days),
      to: new Date(),
      label
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[600px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[600px]">
        <div className="text-center">
          <p className="text-gray-600">No analytics data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-1">Track and analyze your application metrics</p>
      </div>

      {/* Date Range Selector */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => setPresetDateRange(1, 'Last 24 hours')}
          className={`px-4 py-2 rounded-md text-sm font-medium ${
            dateRange.label === 'Last 24 hours'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Last 24 hours
        </button>
        <button
          onClick={() => setPresetDateRange(7, 'Last 7 days')}
          className={`px-4 py-2 rounded-md text-sm font-medium ${
            dateRange.label === 'Last 7 days'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Last 7 days
        </button>
        <button
          onClick={() => setPresetDateRange(30, 'Last 30 days')}
          className={`px-4 py-2 rounded-md text-sm font-medium ${
            dateRange.label === 'Last 30 days'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Last 30 days
        </button>
        <button
          onClick={() => setPresetDateRange(90, 'Last 90 days')}
          className={`px-4 py-2 rounded-md text-sm font-medium ${
            dateRange.label === 'Last 90 days'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Last 90 days
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm font-medium text-gray-500">Page Views</div>
          <div className="mt-1 text-2xl font-semibold text-gray-900">
            {data.summary.totalPageViews.toLocaleString()}
          </div>
          <div className="mt-2 text-sm text-green-600">
            <span className="inline-flex items-center">
              <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              12% from last period
            </span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm font-medium text-gray-500">Unique Visitors</div>
          <div className="mt-1 text-2xl font-semibold text-gray-900">
            {data.summary.uniqueVisitors.toLocaleString()}
          </div>
          <div className="mt-2 text-sm text-green-600">
            <span className="inline-flex items-center">
              <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              8% from last period
            </span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm font-medium text-gray-500">Avg. Session</div>
          <div className="mt-1 text-2xl font-semibold text-gray-900">
            {Math.floor(data.summary.avgSessionDuration / 60)}m {data.summary.avgSessionDuration % 60}s
          </div>
          <div className="mt-2 text-sm text-red-600">
            <span className="inline-flex items-center">
              <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              3% from last period
            </span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm font-medium text-gray-500">Bounce Rate</div>
          <div className="mt-1 text-2xl font-semibold text-gray-900">
            {data.summary.bounceRate.toFixed(1)}%
          </div>
          <div className="mt-2 text-sm text-green-600">
            <span className="inline-flex items-center">
              <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              5% improvement
            </span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm font-medium text-gray-500">Conversion Rate</div>
          <div className="mt-1 text-2xl font-semibold text-gray-900">
            {data.summary.conversionRate.toFixed(1)}%
          </div>
          <div className="mt-2 text-sm text-green-600">
            <span className="inline-flex items-center">
              <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              15% from last period
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('traffic')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'traffic'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Traffic Sources
          </button>
          <button
            onClick={() => setActiveTab('behavior')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'behavior'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            User Behavior
          </button>
          <button
            onClick={() => setActiveTab('conversions')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'conversions'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Conversions
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Page Views Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Page Views Over Time</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.pageViews}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => format(new Date(value), 'MMM d')}
                />
                <YAxis />
                <Tooltip
                  labelFormatter={(value) => format(new Date(value), 'PPP')}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="views"
                  stroke="#4F46E5"
                  name="Page Views"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="unique"
                  stroke="#10B981"
                  name="Unique Visitors"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Device Types Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Device Types</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.deviceTypes}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {data.deviceTypes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Top Pages */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Top Pages</h3>
            <div className="space-y-3">
              {data.topPages.map((page, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{page.path}</div>
                    <div className="text-sm text-gray-500">{page.title}</div>
                  </div>
                  <div className="text-sm text-gray-900">{page.views.toLocaleString()} views</div>
                </div>
              ))}
            </div>
          </div>

          {/* Sessions Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">User Sessions</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.userSessions}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="hour"
                  tickFormatter={(value) => `${value}:00`}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="sessions" fill="#4F46E5" name="Sessions" />
                <Bar dataKey="newUsers" fill="#10B981" name="New Users" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'traffic' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Referrers */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Top Referrers</h3>
            <div className="space-y-3">
              {data.topReferrers.map((referrer, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{referrer.source}</div>
                    <div className="text-sm text-gray-500">{referrer.medium}</div>
                  </div>
                  <div className="text-sm text-gray-900">{referrer.visits.toLocaleString()} visits</div>
                </div>
              ))}
            </div>
          </div>

          {/* Traffic Sources Distribution */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Traffic Sources</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Direct', value: 35 },
                    { name: 'Organic Search', value: 30 },
                    { name: 'Social', value: 20 },
                    { name: 'Referral', value: 10 },
                    { name: 'Email', value: 5 }
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {[0, 1, 2, 3, 4].map((index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'behavior' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">User Flow</h3>
          <div className="text-center text-gray-500 py-12">
            User flow visualization coming soon...
          </div>
        </div>
      )}

      {activeTab === 'conversions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Conversion Funnel */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Conversion Funnel</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={data.conversions}
                layout="horizontal"
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="step" type="category" />
                <Tooltip />
                <Bar dataKey="users" fill="#4F46E5" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Goal Completions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Goal Completions</h3>
            <div className="space-y-4">
              {[
                { name: 'Sign Up', completions: 245, rate: 12.5 },
                { name: 'First Purchase', completions: 89, rate: 4.5 },
                { name: 'Newsletter Subscription', completions: 567, rate: 28.9 },
                { name: 'Contact Form', completions: 123, rate: 6.3 }
              ].map((goal, index) => (
                <div key={index}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900">{goal.name}</span>
                    <span className="text-sm text-gray-500">{goal.completions} ({goal.rate}%)</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-indigo-600 h-2 rounded-full"
                      style={{ width: `${goal.rate * 3}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}