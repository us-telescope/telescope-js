import { TelescopeConfig, ErrorEvent, LogLevel, User } from './types';
import { StackTraceParser } from './utils/stacktrace';
import { ContextCollector } from './utils/context';
import { HttpTransport } from './transport/http';
import { ConsoleTransport } from './transport/console';
import { BreadcrumbManager } from './breadcrumb';

export class Telescope {
  private config: TelescopeConfig;
  private transport: HttpTransport | ConsoleTransport;
  private breadcrumbManager: BreadcrumbManager;
  private isInitialized: boolean = false;

  constructor(config: TelescopeConfig) {
    this.config = {
      environment: 'production',
      debug: false,
      maxBreadcrumbs: 50,
      sampleRate: 1.0,
      maxRetries: 3,
      retryDelay: 1000,
      ...config
    };

    this.breadcrumbManager = new BreadcrumbManager(this.config.maxBreadcrumbs);
    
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
    
    this.isInitialized = true;

    if (this.config.debug) {
      console.log('🔭 Telescope initialized');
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
      // Check sample rate
      if (Math.random() > this.config.sampleRate!) {
        return;
      }

      const exception = await StackTraceParser.parseError(error);
      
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
      // Check sample rate
      if (Math.random() > this.config.sampleRate!) {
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
