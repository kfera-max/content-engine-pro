import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, RadarChart, Radar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell, PolarGrid, PolarAngleAxis, PolarRadiusAxis, AreaChart, Area
} from 'recharts';
import {
  TrendingUp, TrendingDown, AlertCircle, CheckCircle,
  Activity, Users, Package, DollarSign, Globe, Server,
  BarChart3, PieChartIcon, LineChartIcon, FileText,
  Download, RefreshCw, Calendar, Filter, Search
} from 'lucide-react';
import { crossModuleAnalytics, ModuleAnalytics } from '../../services/dataIntegration/crossModuleAnalytics';
import { dynamicReportBuilder, ReportConfig, GeneratedReport } from '../../services/reportGeneration/dynamicReportBuilder';
import { Spinner } from '../../components/Spinner';
import { useAuth } from '../../contexts/AuthContext';

// Color palette for charts
const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, icon, trend, color = 'blue' }) => {
  const trendColor = trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-gray-500';
  const bgColor = `bg-${color}-50 dark:bg-${color}-900/20`;
  const iconColor = `text-${color}-500`;

  return (
    <div className="bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          {change !== undefined && (
            <div className={`flex items-center mt-2 ${trendColor}`}>
              {trend === 'up' ? <TrendingUp className="w-4 h-4 mr-1" /> :
               trend === 'down' ? <TrendingDown className="w-4 h-4 mr-1" /> : null}
              <span className="text-sm font-medium">
                {change > 0 ? '+' : ''}{change}%
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${bgColor}`}>
          <div className={iconColor}>{icon}</div>
        </div>
      </div>
    </div>
  );
};

interface ChartCardProps {
  title: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}

const ChartCard: React.FC<ChartCardProps> = ({ title, children, icon, actions }) => {
  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon && <div className="text-muted-foreground">{icon}</div>}
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      <div className="h-64">
        {children}
      </div>
    </div>
  );
};

const EnterpriseAnalytics: React.FC = () => {
  const { currentUser } = useAuth();
  const [analytics, setAnalytics] = useState<ModuleAnalytics | null>(null);
  const [report, setReport] = useState<GeneratedReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [selectedReportType, setSelectedReportType] = useState<ReportConfig['type']>('comprehensive');
  const [timeRange, setTimeRange] = useState('30d');
  const [activeTab, setActiveTab] = useState<'overview' | 'modules' | 'reports'>('overview');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setIsLoading(true);
    try {
      const data = await crossModuleAnalytics.collectAllAnalytics(currentUser?.id);
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateReport = async () => {
    if (!analytics) return;

    setIsGeneratingReport(true);
    try {
      const config: ReportConfig = {
        type: selectedReportType,
        format: 'markdown',
        includeCharts: true,
        includeRecommendations: true
      };

      const generatedReport = await dynamicReportBuilder.generateReport(config, currentUser?.id);
      setReport(generatedReport);
    } catch (error) {
      console.error('Failed to generate report:', error);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const exportReport = () => {
    if (!report) return;

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner />
        <span className="ml-3 text-lg text-muted-foreground">Loading analytics...</span>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <p className="text-lg text-muted-foreground">Failed to load analytics data</p>
        <button
          onClick={loadAnalytics}
          className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover"
        >
          Retry
        </button>
      </div>
    );
  }

  // Prepare chart data
  const contentDistributionData = [
    { name: 'Published', value: analytics.contentEngine.publishedPosts, color: '#10b981' },
    { name: 'Scheduled', value: analytics.contentEngine.scheduledPosts, color: '#3b82f6' },
    { name: 'Draft', value: analytics.contentEngine.draftPosts, color: '#6b7280' }
  ];

  const apiUsageData = Object.entries(analytics.apiMonitoring.apiUsageByEndpoint).map(([endpoint, count]) => ({
    endpoint: endpoint.replace('/api/', ''),
    requests: count
  }));

  const systemHealthData = [
    { metric: 'CPU', value: 100 - analytics.systemHealth.cpuUsage, fullMark: 100 },
    { metric: 'Memory', value: 100 - analytics.systemHealth.memoryUsage, fullMark: 100 },
    { metric: 'Storage', value: 100 - analytics.systemHealth.storageUsage, fullMark: 100 },
    { metric: 'Uptime', value: analytics.systemHealth.systemUptime, fullMark: 100 },
    { metric: 'Health', value: 100 - (analytics.systemHealth.errorCount * 2), fullMark: 100 }
  ];

  const growthTrendData = [
    { week: 'Week 1', content: 10, users: 100 },
    { week: 'Week 2', content: 25, users: 150 },
    { week: 'Week 3', content: 45, users: 180 },
    { week: 'Week 4', content: analytics.contentEngine.totalPosts, users: 200 }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Enterprise Analytics Dashboard</h1>
        <p className="text-blue-100">Real-time insights and comprehensive business intelligence</p>
        <div className="flex gap-4 mt-6">
          <button
            onClick={loadAnalytics}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Data
          </button>
          <button
            onClick={generateReport}
            disabled={isGeneratingReport}
            className="flex items-center gap-2 px-4 py-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
          >
            {isGeneratingReport ? <Spinner /> : <FileText className="w-4 h-4" />}
            Generate Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-card border border-border rounded-lg">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 px-4 py-2 rounded-md transition-colors ${
            activeTab === 'overview'
              ? 'bg-primary text-white'
              : 'text-muted-foreground hover:bg-accent'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('modules')}
          className={`flex-1 px-4 py-2 rounded-md transition-colors ${
            activeTab === 'modules'
              ? 'bg-primary text-white'
              : 'text-muted-foreground hover:bg-accent'
          }`}
        >
          Module Analytics
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`flex-1 px-4 py-2 rounded-md transition-colors ${
            activeTab === 'reports'
              ? 'bg-primary text-white'
              : 'text-muted-foreground hover:bg-accent'
          }`}
        >
          Reports
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <>
          {/* KPI Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Content"
              value={analytics.contentEngine.totalPosts + analytics.viralShorts.generatedShorts}
              change={analytics.contentEngine.weeklyGrowth}
              icon={<Package className="w-6 h-6" />}
              trend="up"
              color="blue"
            />
            <MetricCard
              title="Active Users"
              value={analytics.userActivity.activeUsers}
              change={15}
              icon={<Users className="w-6 h-6" />}
              trend="up"
              color="green"
            />
            <MetricCard
              title="API Requests"
              value={analytics.apiMonitoring.totalRequests.toLocaleString()}
              change={-2}
              icon={<Activity className="w-6 h-6" />}
              trend="down"
              color="amber"
            />
            <MetricCard
              title="System Uptime"
              value={`${analytics.systemHealth.systemUptime}%`}
              icon={<Server className="w-6 h-6" />}
              trend="neutral"
              color="purple"
            />
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Growth Trend */}
            <ChartCard title="Growth Trends" icon={<LineChartIcon className="w-5 h-5" />}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="content" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                  <Area type="monotone" dataKey="users" stackId="2" stroke="#10b981" fill="#10b981" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Content Distribution */}
            <ChartCard title="Content Distribution" icon={<PieChartIcon className="w-5 h-5" />}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={contentDistributionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {contentDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* API Usage */}
            <ChartCard title="API Usage by Endpoint" icon={<BarChart3 className="w-5 h-5" />}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={apiUsageData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="endpoint" angle={-45} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="requests" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* System Health Radar */}
            <ChartCard title="System Health" icon={<Activity className="w-5 h-5" />}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={systemHealthData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} />
                  <Radar name="Health" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Insights Section */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              AI-Generated Insights
            </h3>
            <div className="space-y-3">
              {analytics.contentEngine.weeklyGrowth > 20 && (
                <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                  <p className="text-sm">
                    Excellent growth! Content production increased by {analytics.contentEngine.weeklyGrowth.toFixed(1)}% this week.
                  </p>
                </div>
              )}
              {analytics.apiMonitoring.errorRate > 0.02 && (
                <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
                  <p className="text-sm">
                    API error rate is {(analytics.apiMonitoring.errorRate * 100).toFixed(2)}%. Consider investigating error patterns.
                  </p>
                </div>
              )}
              {analytics.systemHealth.memoryUsage > 70 && (
                <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
                  <p className="text-sm">
                    Memory usage at {analytics.systemHealth.memoryUsage}%. Infrastructure scaling recommended.
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'modules' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Content Engine Module */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Content Engine</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Posts</span>
                <span className="font-medium">{analytics.contentEngine.totalPosts}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Published</span>
                <span className="font-medium">{analytics.contentEngine.publishedPosts}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Engagement Rate</span>
                <span className="font-medium">{analytics.contentEngine.avgEngagementRate.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Success Rate</span>
                <span className="font-medium">{analytics.contentEngine.generationSuccessRate}%</span>
              </div>
            </div>
          </div>

          {/* YouTube Analyzer Module */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">YouTube Analyzer</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Analyzed Videos</span>
                <span className="font-medium">{analytics.youtube.analyzedVideos}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Views</span>
                <span className="font-medium">{analytics.youtube.totalViews.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sentiment</span>
                <span className="font-medium">
                  {analytics.youtube.sentimentAnalysis.positive}% Positive
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Top Topic</span>
                <span className="font-medium">{analytics.youtube.trendingTopics[0]}</span>
              </div>
            </div>
          </div>

          {/* API Monitoring Module */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">API Monitoring</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Requests</span>
                <span className="font-medium">{analytics.apiMonitoring.totalRequests.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Avg Response</span>
                <span className="font-medium">{analytics.apiMonitoring.avgResponseTime}ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Error Rate</span>
                <span className="font-medium">{(analytics.apiMonitoring.errorRate * 100).toFixed(2)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Monthly Cost</span>
                <span className="font-medium">${analytics.apiMonitoring.costEstimate}</span>
              </div>
            </div>
          </div>

          {/* System Health Module */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">System Health</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">CPU Usage</span>
                <span className="font-medium">{analytics.systemHealth.cpuUsage}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Memory Usage</span>
                <span className="font-medium">{analytics.systemHealth.memoryUsage}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Errors</span>
                <span className="font-medium">{analytics.systemHealth.errorCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Uptime</span>
                <span className="font-medium">{analytics.systemHealth.systemUptime}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Report Generation */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Generate Custom Report</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Report Type</label>
                <select
                  value={selectedReportType}
                  onChange={(e) => setSelectedReportType(e.target.value as ReportConfig['type'])}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                >
                  <option value="comprehensive">Comprehensive</option>
                  <option value="executive">Executive Summary</option>
                  <option value="technical">Technical Analysis</option>
                  <option value="marketing">Marketing Insights</option>
                  <option value="financial">Financial Report</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Time Range</label>
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                >
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                  <option value="1y">Last year</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={generateReport}
                  disabled={isGeneratingReport}
                  className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover disabled:opacity-50"
                >
                  {isGeneratingReport ? 'Generating...' : 'Generate Report'}
                </button>
              </div>
            </div>
          </div>

          {/* Generated Report Display */}
          {report && (
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">{report.title}</h3>
                <button
                  onClick={exportReport}
                  className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-accent"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>

              <div className="prose prose-sm max-w-none">
                <div className="mb-6 p-4 bg-accent rounded-lg">
                  <h4 className="font-semibold mb-2">Executive Summary</h4>
                  <p className="text-sm whitespace-pre-wrap">{report.executiveSummary}</p>
                </div>

                {report.sections.map(section => (
                  <div key={section.id} className="mb-6">
                    <h4 className="font-semibold mb-2">{section.title}</h4>
                    <div className="text-sm whitespace-pre-wrap">{section.content}</div>
                  </div>
                ))}

                {report.recommendations && report.recommendations.length > 0 && (
                  <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-semibold mb-2">Recommendations</h4>
                    <ul className="list-disc list-inside space-y-1">
                      {report.recommendations.map((rec, index) => (
                        <li key={index} className="text-sm">{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EnterpriseAnalytics;