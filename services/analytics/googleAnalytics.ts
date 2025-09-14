/**
 * Google Analytics Integration Service
 * Production-ready analytics tracking
 */

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
    dataLayer: any[];
  }
}

export class GoogleAnalyticsService {
  private static instance: GoogleAnalyticsService;
  private measurementId: string = '';
  private isInitialized = false;

  static getInstance(): GoogleAnalyticsService {
    if (!GoogleAnalyticsService.instance) {
      GoogleAnalyticsService.instance = new GoogleAnalyticsService();
    }
    return GoogleAnalyticsService.instance;
  }

  /**
   * Initialize Google Analytics
   */
  initialize(measurementId: string): void {
    if (this.isInitialized || !measurementId) return;

    this.measurementId = measurementId;

    // Add Google Analytics script
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);

    // Initialize dataLayer
    window.dataLayer = window.dataLayer || [];
    window.gtag = function() {
      window.dataLayer.push(arguments);
    };

    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      send_page_view: true,
      cookie_flags: 'SameSite=None;Secure'
    });

    this.isInitialized = true;
    console.log('Google Analytics initialized:', measurementId);
  }

  /**
   * Track page view
   */
  trackPageView(path: string, title?: string): void {
    if (!this.isInitialized) return;

    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: title || document.title,
      page_location: window.location.href
    });
  }

  /**
   * Track custom event
   */
  trackEvent(
    category: string,
    action: string,
    label?: string,
    value?: number
  ): void {
    if (!this.isInitialized) return;

    window.gtag('event', action, {
      event_category: category,
      event_label: label,
      value: value
    });
  }

  /**
   * Track user properties
   */
  setUserProperties(properties: Record<string, any>): void {
    if (!this.isInitialized) return;

    window.gtag('set', 'user_properties', properties);
  }

  /**
   * Track conversion
   */
  trackConversion(conversionId: string, value?: number, currency?: string): void {
    if (!this.isInitialized) return;

    window.gtag('event', 'conversion', {
      send_to: conversionId,
      value: value,
      currency: currency || 'USD'
    });
  }

  /**
   * Track form submission
   */
  trackFormSubmission(formName: string, success: boolean): void {
    this.trackEvent('Form', success ? 'Submit Success' : 'Submit Error', formName);
  }

  /**
   * Track API call
   */
  trackApiCall(endpoint: string, method: string, success: boolean, duration?: number): void {
    this.trackEvent('API', `${method} ${success ? 'Success' : 'Error'}`, endpoint, duration);
  }

  /**
   * Track user engagement
   */
  trackEngagement(feature: string, action: string, value?: number): void {
    this.trackEvent('Engagement', action, feature, value);
  }

  /**
   * Track error
   */
  trackError(error: string, fatal: boolean = false): void {
    this.trackEvent('Error', fatal ? 'Fatal' : 'Non-Fatal', error);
  }

  /**
   * Track timing
   */
  trackTiming(category: string, variable: string, time: number, label?: string): void {
    if (!this.isInitialized) return;

    window.gtag('event', 'timing_complete', {
      name: variable,
      value: time,
      event_category: category,
      event_label: label
    });
  }
}

export const analyticsService = GoogleAnalyticsService.getInstance();