// Standalone Telescope script with auto-initialization
// This file includes everything needed for script tag usage

// Import all necessary modules
import { TelescopeConfig, ErrorEvent, LogLevel, User } from './types';
import { StackTraceParser } from './utils/stacktrace';
import { ContextCollector } from './utils/context';
import { HttpTransport } from './transport/http';
import { ConsoleTransport } from './transport/console';
import { BreadcrumbManager } from './breadcrumb';
import { PerformanceMonitor } from './utils/performance';
import { SessionReplay } from './utils/session-replay';
import { OfflineManager } from './utils/offline';

// Import and re-export the main Telescope class and functions
import { Telescope, init, getCurrentScope, captureException, captureMessage, addBreadcrumb, setUser, setTag, setContext } from './telescope';

export { Telescope, init, getCurrentScope, captureException, captureMessage, addBreadcrumb, setUser, setTag, setContext };

// Make Telescope available globally for script tag usage
declare global {
  interface Window {
    Telescope: any;
    telescope: any;
  }
}

// Auto-initialization code (inlined from auto-init.ts)
interface AutoInitConfig {
  dsn?: string;
  environment?: string;
  debug?: boolean;
  projectId?: string;
  endpoint?: string;
}

// Default configuration
const DEFAULT_CONFIG: Partial<TelescopeConfig> = {
  environment: 'production',
  debug: false,
  maxBreadcrumbs: 50,
  sampleRate: 1.0,
  maxRetries: 3,
  retryDelay: 1000,
  performance: {
    enabled: true,
    webVitals: true,
    resourceTiming: true,
    memoryUsage: true
  },
  sessionReplay: {
    enabled: false,
    maxDuration: 300000, // 5 minutes
    maxEvents: 1000,
    privacy: {
      maskText: true,
      maskInputs: true,
      blockUrls: [],
      blockSelectors: []
    }
  },
  offline: {
    enabled: true,
    maxQueueSize: 100,
    maxRetries: 3,
    retryDelay: 1000
  },
  stackTrace: {
    sourceMaps: true,
    offline: false,
    maxDepth: 50
  }
};

/**
 * Extract project ID from script src URL
 * Supports formats like:
 * - https://cdn.telescope.com/telescope.js?project=your-project-id
 * - https://cdn.telescope.com/telescope.js?p=your-project-id
 * - https://cdn.telescope.com/telescope.js?projectId=your-project-id
 */
function extractProjectIdFromScript(): string | null {
  const scripts = document.getElementsByTagName('script');
  
  for (let i = 0; i < scripts.length; i++) {
    const script = scripts[i];
    const src = script.src;
    
    if (src && src.includes('telescope')) {
      try {
        const url = new URL(src);
        const params = url.searchParams;
        
        // Try different parameter names
        return params.get('project') || 
               params.get('p') || 
               params.get('projectId') || 
               params.get('project_id') ||
               null;
      } catch (e) {
        console.warn('🔭 Telescope: Could not parse script URL:', src);
      }
    }
  }
  
  return null;
}

/**
 * Extract configuration from data attributes on script tag
 */
function extractConfigFromScript(): AutoInitConfig {
  const scripts = document.getElementsByTagName('script');
  
  for (let i = 0; i < scripts.length; i++) {
    const script = scripts[i];
    const src = script.src;
    
    if (src && src.includes('telescope')) {
      const config: AutoInitConfig = {};
      
      // Extract from data attributes
      if (script.dataset.projectId) {
        config.projectId = script.dataset.projectId;
      }
      if (script.dataset.environment) {
        config.environment = script.dataset.environment;
      }
      if (script.dataset.debug) {
        config.debug = script.dataset.debug === 'true';
      }
      if (script.dataset.endpoint) {
        config.endpoint = script.dataset.endpoint;
      }
      
      return config;
    }
  }
  
  return {};
}

/**
 * Build DSN from project ID and endpoint
 */
function buildDSN(projectId: string, endpoint?: string): string {
  const baseEndpoint = endpoint || 'https://api.telescope.com';
  return `${baseEndpoint}/api/v1/events/${projectId}`;
}

/**
 * Setup global error handlers
 */
function setupGlobalErrorHandlers(telescope: any): void {
  // Unhandled errors
  window.addEventListener('error', (event) => {
    telescope.captureException(event.error || new Error(event.message), {
      level: 'error',
      tags: {
        type: 'unhandled_error',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      }
    });
  });
  
  // Unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    telescope.captureException(
      event.reason instanceof Error ? event.reason : new Error(String(event.reason)),
      {
        level: 'error',
        tags: {
          type: 'unhandled_promise_rejection'
        }
      }
    );
  });
}

/**
 * Setup performance monitoring
 */
function setupPerformanceMonitoring(telescope: any): void {
  // Web Vitals
  if (telescope.config.performance?.webVitals) {
    // LCP - Largest Contentful Paint
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      telescope.measurePerformance('web-vital-lcp', lastEntry.startTime);
    }).observe({ entryTypes: ['largest-contentful-paint'] });
    
    // FID - First Input Delay
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry) => {
        telescope.measurePerformance('web-vital-fid', (entry as any).processingStart - entry.startTime);
      });
    }).observe({ entryTypes: ['first-input'] });
    
    // CLS - Cumulative Layout Shift
    let clsValue = 0;
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry: any) => {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      });
      telescope.measurePerformance('web-vital-cls', clsValue);
    }).observe({ entryTypes: ['layout-shift'] });
  }
  
  // Resource timing
  if (telescope.config.performance?.resourceTiming) {
    window.addEventListener('load', () => {
      const resources = performance.getEntriesByType('resource');
      resources.forEach((resource) => {
        telescope.measurePerformance(`resource-${resource.name}`, resource.duration);
      });
    });
  }
  
  // Memory usage
  if (telescope.config.performance?.memoryUsage && 'memory' in performance) {
    setInterval(() => {
      const memory = (performance as any).memory;
      if (memory) {
        telescope.measurePerformance('memory-used', memory.usedJSHeapSize);
        telescope.measurePerformance('memory-total', memory.totalJSHeapSize);
        telescope.measurePerformance('memory-limit', memory.jsHeapSizeLimit);
      }
    }, 30000); // Every 30 seconds
  }
}

/**
 * Setup session replay
 */
function setupSessionReplay(telescope: any): void {
  if (telescope.startSessionReplay) {
    telescope.startSessionReplay();
  }
}

/**
 * Auto-initialize Telescope from script tag
 */
function autoInit(): void {
  try {
    // Extract project ID from script src
    const projectIdFromUrl = extractProjectIdFromScript();
    
    // Extract configuration from data attributes
    const scriptConfig = extractConfigFromScript();
    
    // Use project ID from URL or data attribute
    const projectId = projectIdFromUrl || scriptConfig.projectId;
    
    if (!projectId) {
      console.warn('🔭 Telescope: No project ID found in script tag. Please add ?project=your-project-id to the script src or data-project-id attribute.');
      return;
    }
    
    // Build configuration
    const config: TelescopeConfig = {
      ...DEFAULT_CONFIG,
      dsn: buildDSN(projectId, scriptConfig.endpoint),
      environment: scriptConfig.environment || DEFAULT_CONFIG.environment || 'production',
      debug: scriptConfig.debug || DEFAULT_CONFIG.debug || false
    } as TelescopeConfig;
    
    // Use the imported init function
    
    // Initialize Telescope
    const telescope = init(config);
    
    // Add global error handlers
    setupGlobalErrorHandlers(telescope);
    
    // Add performance monitoring
    if (config.performance?.enabled) {
      setupPerformanceMonitoring(telescope);
    }
    
    // Add session replay if enabled
    if (config.sessionReplay?.enabled) {
      setupSessionReplay(telescope);
    }
    
    console.log('🔭 Telescope auto-initialized with project:', projectId);
    
  } catch (error) {
    console.error('🔭 Telescope auto-initialization failed:', error);
  }
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', autoInit);
} else {
  autoInit();
}

// Export for manual initialization if needed
export { autoInit, extractProjectIdFromScript, extractConfigFromScript };