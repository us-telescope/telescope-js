import { Breadcrumb } from '../types';

export interface PerformanceMetrics {
  // Web Vitals
  lcp?: number; // Largest Contentful Paint
  fid?: number; // First Input Delay
  cls?: number; // Cumulative Layout Shift
  fcp?: number; // First Contentful Paint
  ttfb?: number; // Time to First Byte
  
  // Navigation Timing
  domContentLoaded?: number;
  loadComplete?: number;
  
  // Resource Timing
  resourceCount?: number;
  resourceErrors?: number;
  
  // Memory Usage (if available)
  memoryUsage?: {
    usedJSHeapSize?: number;
    totalJSHeapSize?: number;
    jsHeapSizeLimit?: number;
  };
  
  // Network Information
  networkInfo?: {
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
  };
}

export class PerformanceMonitor {
  private static metrics: PerformanceMetrics = {};
  private static observers: PerformanceObserver[] = [];
  private static isInitialized = false;

  static initialize(): void {
    if (this.isInitialized) return;
    
    this.observeWebVitals();
    this.observeResourceTiming();
    this.observeNavigationTiming();
    this.observeMemoryUsage();
    this.observeNetworkInfo();
    
    this.isInitialized = true;
  }

  static getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  static addBreadcrumb(level: 'error' | 'warning' | 'info' | 'debug' = 'info'): Breadcrumb {
    return {
      timestamp: Date.now(),
      type: 'custom',
      category: 'performance',
      level,
      message: 'Performance metrics collected',
      data: this.getMetrics()
    };
  }

  private static observeWebVitals(): void {
    // Largest Contentful Paint (LCP)
    if ('PerformanceObserver' in window) {
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1] as any;
          this.metrics.lcp = lastEntry.startTime;
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        this.observers.push(lcpObserver);
      } catch (error) {
        console.warn('Telescope: LCP observation not supported');
      }

      // First Input Delay (FID)
      try {
        const fidObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry: any) => {
            this.metrics.fid = entry.processingStart - entry.startTime;
          });
        });
        fidObserver.observe({ entryTypes: ['first-input'] });
        this.observers.push(fidObserver);
      } catch (error) {
        console.warn('Telescope: FID observation not supported');
      }

      // Cumulative Layout Shift (CLS)
      try {
        let clsValue = 0;
        const clsObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry: any) => {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          });
          this.metrics.cls = clsValue;
        });
        clsObserver.observe({ entryTypes: ['layout-shift'] });
        this.observers.push(clsObserver);
      } catch (error) {
        console.warn('Telescope: CLS observation not supported');
      }
    }

    // First Contentful Paint (FCP) - fallback method
    if ('performance' in window && 'getEntriesByType' in performance) {
      try {
        const fcpEntries = performance.getEntriesByType('paint');
        const fcpEntry = fcpEntries.find(entry => entry.name === 'first-contentful-paint');
        if (fcpEntry) {
          this.metrics.fcp = fcpEntry.startTime;
        }
      } catch (error) {
        console.warn('Telescope: FCP measurement failed');
      }
    }
  }

  private static observeResourceTiming(): void {
    if ('PerformanceObserver' in window) {
      try {
        const resourceObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          let resourceCount = 0;
          let resourceErrors = 0;

          entries.forEach((entry: any) => {
            resourceCount++;
            if (entry.transferSize === 0 && entry.decodedBodySize > 0) {
              resourceErrors++;
            }
          });

          this.metrics.resourceCount = resourceCount;
          this.metrics.resourceErrors = resourceErrors;
        });
        resourceObserver.observe({ entryTypes: ['resource'] });
        this.observers.push(resourceObserver);
      } catch (error) {
        console.warn('Telescope: Resource timing observation not supported');
      }
    }
  }

  private static observeNavigationTiming(): void {
    if ('performance' in window && 'timing' in performance) {
      const timing = (performance as any).timing;
      
      // Time to First Byte
      if (timing.responseStart && timing.navigationStart) {
        this.metrics.ttfb = timing.responseStart - timing.navigationStart;
      }

      // DOM Content Loaded
      if (timing.domContentLoadedEventEnd && timing.navigationStart) {
        this.metrics.domContentLoaded = timing.domContentLoadedEventEnd - timing.navigationStart;
      }

      // Load Complete
      if (timing.loadEventEnd && timing.navigationStart) {
        this.metrics.loadComplete = timing.loadEventEnd - timing.navigationStart;
      }
    }
  }

  private static observeMemoryUsage(): void {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      this.metrics.memoryUsage = {
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
        jsHeapSizeLimit: memory.jsHeapSizeLimit
      };
    }
  }

  private static observeNetworkInfo(): void {
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      this.metrics.networkInfo = {
        effectiveType: connection.effectiveType,
        downlink: connection.downlink,
        rtt: connection.rtt
      };
    }
  }

  static destroy(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    this.isInitialized = false;
  }

  // Custom performance measurement
  static measure(name: string, fn: () => void): number {
    const start = performance.now();
    fn();
    const end = performance.now();
    const duration = end - start;
    
    // Add to breadcrumbs
    this.addBreadcrumb('info');
    
    return duration;
  }

  static async measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    const result = await fn();
    const end = performance.now();
    const duration = end - start;
    
    // Add to breadcrumbs
    this.addBreadcrumb('info');
    
    return result;
  }

  // Mark performance milestones
  static mark(name: string): void {
    if ('mark' in performance) {
      performance.mark(name);
    }
  }

  static measureBetween(startMark: string, endMark: string): number | null {
    if ('measure' in performance) {
      try {
        performance.measure(`${startMark}-to-${endMark}`, startMark, endMark);
        const measures = performance.getEntriesByName(`${startMark}-to-${endMark}`);
        return measures.length > 0 ? measures[0].duration : null;
      } catch (error) {
        return null;
      }
    }
    return null;
  }
}
