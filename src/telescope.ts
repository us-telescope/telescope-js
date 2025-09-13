import { TelescopeConfig, ErrorEvent, LogLevel, User } from './types';
import { StackTraceParser } from './utils/stacktrace';
import { ContextCollector } from './utils/context';
import { HttpTransport } from './transport/http';
import { ConsoleTransport } from './transport/console';
import { BreadcrumbManager } from './breadcrumb';
import { PerformanceMonitor } from './utils/performance';
import { SessionReplay } from './utils/session-replay';
import { OfflineManager } from './utils/offline';
import { ClientSampler } from './utils/sampling';

export class Telescope {
  private config: TelescopeConfig;
  private transport: HttpTransport | ConsoleTransport;
  private breadcrumbManager: BreadcrumbManager;
  private sampler: ClientSampler;
  private isInitialized: boolean = false;

  constructor(config: TelescopeConfig) {
    this.config = {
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
      },
      sampling: {
        enabled: false,
        baseRate: 1.0,
        levelRates: {
          fatal: 1.0,
          error: 1.0,
          warning: 0.5,
          info: 0.1,
          debug: 0.01
        },
        userSampling: {
          enabled: false,
          newUserBoost: 1.5,
          newUserThreshold: 10
        },
        timeSampling: {
          enabled: false,
          businessHoursMultiplier: 1.2,
          businessHoursStart: 9,
          businessHoursEnd: 17
        },
        rateLimiting: {
          enabled: false,
          maxEventsPerMinute: 100
        }
      },
      ...config
    };

    this.breadcrumbManager = new BreadcrumbManager(this.config.maxBreadcrumbs);
    this.sampler = new ClientSampler(this.config);
    
    // Choose transport based on DSN
    if (this.config.dsn && this.config.dsn.startsWith('http')) {
      this.transport = new HttpTransport(
        this.config.dsn,
        this.config.maxRetries,
        this.config.retryDelay
      );
    } else {
      this.transport = new ConsoleTransport();
    }

    this.initialize();
  }

  private initialize(): void {
    if (this.isInitialized) return;

    this.setupGlobalErrorHandlers();
    this.setupConsoleInterception();
    this.setupUnhandledRejectionHandler();
    
    // Initialize performance monitoring
    if (this.config.performance?.enabled) {
      PerformanceMonitor.initialize();
    }
    
    // Initialize session replay
    if (this.config.sessionReplay?.enabled) {
      SessionReplay.initialize({
        enabled: this.config.sessionReplay.enabled,
        maxDuration: this.config.sessionReplay.maxDuration || 300000,
        maxEvents: this.config.sessionReplay.maxEvents || 1000,
        privacy: {
          maskText: this.config.sessionReplay.privacy?.maskText ?? true,
          maskInputs: this.config.sessionReplay.privacy?.maskInputs ?? true,
          blockUrls: this.config.sessionReplay.privacy?.blockUrls || [],
          blockSelectors: this.config.sessionReplay.privacy?.blockSelectors || []
        }
      });
    }
    
    // Initialize offline support
    if (this.config.offline?.enabled) {
      OfflineManager.initialize(this.config.offline);
    }
    
    this.isInitialized = true;

    if (this.config.debug) {
      console.log('🔭 Telescope initialized with enhanced features');
    }
  }

  private setupGlobalErrorHandlers(): void {
    // Handle uncaught errors
    window.addEventListener('error', (event) => {
      this.captureException(event.error || new Error(event.message), {
        extra: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        }
      });
    });

    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.captureException(
        event.reason instanceof Error ? event.reason : new Error(String(event.reason)),
        {
          extra: {
            type: 'unhandled_promise_rejection'
          }
        }
      );
    });
  }

  private setupConsoleInterception(): void {
    const originalConsole = {
      error: console.error,
      warn: console.warn,
      info: console.info,
      log: console.log
    };

    console.error = (...args) => {
      this.breadcrumbManager.addConsole('error', args.join(' '), args);
      originalConsole.error.apply(console, args);
    };

    console.warn = (...args) => {
      this.breadcrumbManager.addConsole('warning', args.join(' '), args);
      originalConsole.warn.apply(console, args);
    };

    console.info = (...args) => {
      this.breadcrumbManager.addConsole('info', args.join(' '), args);
      originalConsole.info.apply(console, args);
    };

    console.log = (...args) => {
      this.breadcrumbManager.addConsole('debug', args.join(' '), args);
      originalConsole.log.apply(console, args);
    };
  }

  private setupUnhandledRejectionHandler(): void {
    // Additional setup for promise rejections if needed
  }

  async captureException(error: Error, context?: Partial<ErrorEvent>): Promise<void> {
    try {
      // Check advanced sampling
      const samplingDecision = this.sampler.shouldSample('error', error, context?.user);
      if (!samplingDecision.shouldSample) {
        if (this.config.debug) {
          console.log(`[Telescope] Error sampled out: ${samplingDecision.reason} (rate: ${samplingDecision.samplingRate})`);
        }
        return;
      }

      const exception = await StackTraceParser.parseError(error, this.config.stackTrace);
      
      const event: ErrorEvent = {
        event_id: this.generateEventId(),
        timestamp: Date.now(),
        level: 'error',
        platform: 'javascript',
        sdk: {
          name: 'telescope-js',
          version: '0.1.0'
        },
        exception: {
          values: [exception]
        },
        breadcrumbs: this.breadcrumbManager.getBreadcrumbs(),
        context: {
          runtime: ContextCollector.getRuntimeContext(),
          os: ContextCollector.getOSContext(),
          browser: ContextCollector.getBrowserContext(),
          telegram: ContextCollector.getTelegramContext() || undefined
        },
        extra: {
          ...this.getPerformanceMetricsData(),
          ...context?.extra
        },
        ...context
      };

      // Apply beforeSend hook
      if (this.config.beforeSend) {
        const modifiedEvent = this.config.beforeSend(event);
        if (modifiedEvent === null) {
          return; // Event was filtered out
        }
        Object.assign(event, modifiedEvent);
      }

      // Add breadcrumb for this error
      this.breadcrumbManager.addError(error);

      // Send the event
      await this.transport.send(event);

      if (this.config.debug) {
        console.log('🔭 Error captured:', event.event_id);
      }
    } catch (sendError) {
      if (this.config.debug) {
        console.error('🔭 Failed to capture error:', sendError);
      }
    }
  }

  async captureMessage(message: string, level: LogLevel = 'info', context?: Partial<ErrorEvent>): Promise<void> {
    try {
      // Check advanced sampling
      const samplingDecision = this.sampler.shouldSample(level, undefined, context?.user);
      if (!samplingDecision.shouldSample) {
        if (this.config.debug) {
          console.log(`[Telescope] Message sampled out: ${samplingDecision.reason} (rate: ${samplingDecision.samplingRate})`);
        }
        return;
      }

      const event: ErrorEvent = {
        event_id: this.generateEventId(),
        timestamp: Date.now(),
        level,
        platform: 'javascript',
        sdk: {
          name: 'telescope-js',
          version: '0.1.0'
        },
        breadcrumbs: this.breadcrumbManager.getBreadcrumbs(),
        context: {
          runtime: ContextCollector.getRuntimeContext(),
          os: ContextCollector.getOSContext(),
          browser: ContextCollector.getBrowserContext(),
          telegram: ContextCollector.getTelegramContext() || undefined
        },
        extra: {
          message
        },
        ...context
      };

      // Apply beforeSend hook
      if (this.config.beforeSend) {
        const modifiedEvent = this.config.beforeSend(event);
        if (modifiedEvent === null) {
          return; // Event was filtered out
        }
        Object.assign(event, modifiedEvent);
      }

      // Add breadcrumb for this message
      this.breadcrumbManager.addConsole(level, message);

      // Send the event
      await this.transport.send(event);

      if (this.config.debug) {
        console.log('🔭 Message captured:', event.event_id);
      }
    } catch (sendError) {
      if (this.config.debug) {
        console.error('🔭 Failed to capture message:', sendError);
      }
    }
  }

  addBreadcrumb(breadcrumb: Parameters<BreadcrumbManager['add']>[0]): void {
    this.breadcrumbManager.add(breadcrumb);
  }

  setUser(user: User): void {
    // Store user info for future events
    this.addBreadcrumb({
      type: 'user',
      category: 'user',
      message: `User set: ${user.id || user.username || 'anonymous'}`,
      data: user
    });
  }

  setTag(key: string, value: string): void {
    this.addBreadcrumb({
      type: 'custom',
      category: 'tag',
      message: `Tag set: ${key}=${value}`,
      data: { key, value }
    });
  }

  setContext(key: string, context: any): void {
    this.addBreadcrumb({
      type: 'custom',
      category: 'context',
      message: `Context set: ${key}`,
      data: { key, context }
    });
  }

  clearBreadcrumbs(): void {
    this.breadcrumbManager.clear();
  }

  private generateEventId(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  // Public API methods
  getConfig(): TelescopeConfig {
    return { ...this.config };
  }

  isReady(): boolean {
    return this.isInitialized;
  }

  // Performance monitoring
  getPerformanceMetrics() {
    return PerformanceMonitor.getMetrics();
  }

  measurePerformance<T>(name: string, fn: () => T): T {
    return PerformanceMonitor.measure(name, fn) as T;
  }

  async measurePerformanceAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    return PerformanceMonitor.measureAsync(name, fn) as Promise<T>;
  }

  markPerformance(name: string): void {
    PerformanceMonitor.mark(name);
  }

  measureBetween(startMark: string, endMark: string): number | null {
    return PerformanceMonitor.measureBetween(startMark, endMark);
  }

  // Session replay
  startSessionReplay(): void {
    SessionReplay.startRecording();
  }

  stopSessionReplay(): void {
    SessionReplay.stopRecording();
  }

  getSessionEvents() {
    return SessionReplay.getEvents();
  }

  // Offline support
  isOffline(): boolean {
    return !OfflineManager.isConnected();
  }

  getOfflineQueueSize(): number {
    return OfflineManager.getQueueSize();
  }

  // Sampling statistics
  getSamplingStats() {
    return this.sampler.getStats();
  }

  processOfflineQueue(): Promise<void> {
    return OfflineManager.processQueue();
  }

  // Enhanced breadcrumbs
  addPerformanceBreadcrumb(): void {
    this.addBreadcrumb(PerformanceMonitor.addBreadcrumb());
  }

  addSessionReplayBreadcrumb(): void {
    this.addBreadcrumb(SessionReplay.getBreadcrumb());
  }

  // Private helper methods
  private getPerformanceMetricsData() {
    if (this.config.performance?.enabled) {
      return {
        performance: PerformanceMonitor.getMetrics()
      };
    }
    return {};
  }
}

// Global instance management
let globalTelescope: Telescope | null = null;

export function init(config: TelescopeConfig): Telescope {
  if (globalTelescope) {
    console.warn('🔭 Telescope already initialized');
    return globalTelescope;
  }

  globalTelescope = new Telescope(config);
  return globalTelescope;
}

export function getCurrentScope(): Telescope | null {
  return globalTelescope;
}

export function captureException(error: Error, context?: Partial<ErrorEvent>): Promise<void> {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return Promise.resolve();
  }
  return globalTelescope.captureException(error, context);
}

export function captureMessage(message: string, level?: LogLevel, context?: Partial<ErrorEvent>): Promise<void> {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return Promise.resolve();
  }
  return globalTelescope.captureMessage(message, level, context);
}

export function addBreadcrumb(breadcrumb: Parameters<BreadcrumbManager['add']>[0]): void {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return;
  }
  globalTelescope.addBreadcrumb(breadcrumb);
}

export function setUser(user: User): void {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return;
  }
  globalTelescope.setUser(user);
}

export function setTag(key: string, value: string): void {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return;
  }
  globalTelescope.setTag(key, value);
}

export function setContext(key: string, context: any): void {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return;
  }
  globalTelescope.setContext(key, context);
}

// Performance monitoring
export function getPerformanceMetrics() {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return {};
  }
  return globalTelescope.getPerformanceMetrics();
}

export function measurePerformance<T>(name: string, fn: () => T): T {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return fn();
  }
  return globalTelescope.measurePerformance(name, fn);
}

export function measurePerformanceAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return fn();
  }
  return globalTelescope.measurePerformanceAsync(name, fn);
}

export function markPerformance(name: string): void {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return;
  }
  globalTelescope.markPerformance(name);
}

// Session replay
export function startSessionReplay(): void {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return;
  }
  globalTelescope.startSessionReplay();
}

export function stopSessionReplay(): void {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return;
  }
  globalTelescope.stopSessionReplay();
}

export function getSessionEvents() {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return [];
  }
  return globalTelescope.getSessionEvents();
}

// Offline support
export function isOffline(): boolean {
  if (!globalTelescope) {
    return false;
  }
  return globalTelescope.isOffline();
}

export function getOfflineQueueSize(): number {
  if (!globalTelescope) {
    return 0;
  }
  return globalTelescope.getOfflineQueueSize();
}

export function processOfflineQueue(): Promise<void> {
  if (!globalTelescope) {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return Promise.resolve();
  }
  return globalTelescope.processOfflineQueue();
}

// Sampling statistics
export function getSamplingStats() {
  if (!globalTelescope) {
    return null;
  }
  return globalTelescope.getSamplingStats();
}
