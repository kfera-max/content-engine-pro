/**
 * Cloudflare Analytics Integration
 * Web Analytics and Rum Analytics
 */

export class CloudflareAnalyticsService {
  private static instance: CloudflareAnalyticsService;
  private token: string = '';
  private isInitialized = false;

  static getInstance(): CloudflareAnalyticsService {
    if (!CloudflareAnalyticsService.instance) {
      CloudflareAnalyticsService.instance = new CloudflareAnalyticsService();
    }
    return CloudflareAnalyticsService.instance;
  }

  /**
   * Initialize Cloudflare Web Analytics
   */
  initializeWebAnalytics(token: string): void {
    if (this.isInitialized || !token) return;

    this.token = token;

    // Add Cloudflare Web Analytics script
    const script = document.createElement('script');
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.setAttribute('data-cf-beacon', `{"token": "${token}"}`);
    document.body.appendChild(script);

    this.isInitialized = true;
    console.log('Cloudflare Web Analytics initialized');
  }

  /**
   * Track custom event using Cloudflare KV
   */
  async trackCustomEvent(
    eventType: string,
    eventData: Record<string, any>
  ): Promise<void> {
    try {
      // Send to Cloudflare Worker for KV storage
      const response = await fetch('/api/analytics/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: eventType,
          data: eventData,
          timestamp: Date.now(),
          url: window.location.href,
          userAgent: navigator.userAgent
        })
      });

      if (!response.ok) {
        console.error('Failed to track event:', response.statusText);
      }
    } catch (error) {
      console.error('Error tracking event:', error);
    }
  }

  /**
   * Track performance metrics
   */
  trackPerformance(): void {
    if (!window.performance) return;

    const perfData = window.performance.timing;
    const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
    const connectTime = perfData.responseEnd - perfData.requestStart;
    const renderTime = perfData.domComplete - perfData.domLoading;

    this.trackCustomEvent('performance', {
      pageLoadTime,
      connectTime,
      renderTime,
      domContentLoaded: perfData.domContentLoadedEventEnd - perfData.navigationStart
    });
  }

  /**
   * Track Core Web Vitals
   */
  trackWebVitals(): void {
    // Largest Contentful Paint (LCP)
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.trackCustomEvent('web-vitals', {
        metric: 'LCP',
        value: lastEntry.renderTime || lastEntry.loadTime
      });
    }).observe({ type: 'largest-contentful-paint', buffered: true });

    // First Input Delay (FID)
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        if (entry.entryType === 'first-input') {
          this.trackCustomEvent('web-vitals', {
            metric: 'FID',
            value: entry.processingStart - entry.startTime
          });
        }
      });
    }).observe({ type: 'first-input', buffered: true });

    // Cumulative Layout Shift (CLS)
    let clsValue = 0;
    let clsEntries: PerformanceEntry[] = [];

    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!(entry as any).hadRecentInput) {
          clsEntries.push(entry);
          clsValue += (entry as any).value;
        }
      }
    }).observe({ type: 'layout-shift', buffered: true });

    // Report CLS when page is about to unload
    window.addEventListener('beforeunload', () => {
      if (clsEntries.length > 0) {
        this.trackCustomEvent('web-vitals', {
          metric: 'CLS',
          value: clsValue
        });
      }
    });
  }

  /**
   * Get analytics data from Cloudflare
   */
  async getAnalyticsData(
    startDate: string,
    endDate: string
  ): Promise<any> {
    try {
      const response = await fetch('/api/analytics/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ startDate, endDate })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch analytics data');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching analytics:', error);
      return null;
    }
  }
}

export const cloudflareAnalytics = CloudflareAnalyticsService.getInstance();