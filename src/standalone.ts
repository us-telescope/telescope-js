// Standalone Telescope script with auto-initialization
// This file includes everything needed for script tag usage

// All dependencies are inlined to avoid external file requests

// Types and interfaces
interface TelescopeConfig {
  dsn?: string;
  environment?: string;
  debug?: boolean;
  maxBreadcrumbs?: number;
  sampleRate?: number;
  maxRetries?: number;
  retryDelay?: number;
  performance?: {
    enabled: boolean;
    webVitals: boolean;
    resourceTiming: boolean;
    memoryUsage: boolean;
  };
  sessionReplay?: {
    enabled: boolean;
    maxDuration: number;
    maxEvents: number;
    privacy: {
      maskText: boolean;
      maskInputs: boolean;
      blockUrls: string[];
      blockSelectors: string[];
    };
  };
  offline?: {
    enabled: boolean;
    maxQueueSize: number;
    maxRetries: number;
    retryDelay: number;
  };
  stackTrace?: {
    sourceMaps: boolean;
    offline: boolean;
    maxDepth: number;
  };
  beforeSend?: (event: any) => any | null;
}

interface ErrorEvent {
  event_id: string;
  timestamp: number;
  level: string;
  platform: string;
  project_id: string;
  message?: string;
  sdk: {
    name: string;
    version: string;
  };
  exception?: {
    values: any[];
  };
  breadcrumbs?: any[];
  context?: any;
  extra?: any;
  tags?: any;
  user?: {
    id?: string;
    username?: string;
    email?: string;
  };
  request?: {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
  };
  session_id?: string;
}

interface LogLevel {
  error: 'error';
  warning: 'warning';
  info: 'info';
  debug: 'debug';
}

interface User {
  id?: string;
  username?: string;
  email?: string;
  [key: string]: any;
}

// StackTraceParser class (simplified)
class StackTraceParser {
  static async parseError(error: Error, options: any = {}) {
    try {
      const stack = error.stack || '';
      const frames = this.parseStackString(stack);
      return {
        type: error.constructor.name || 'Error',
        value: error.message,
        stacktrace: { frames: frames.stacktrace.frames },
        mechanism: { type: 'onerror', handled: false }
      };
    } catch (e) {
      return {
        type: error.constructor.name || 'Error',
        value: error.message,
        mechanism: { type: 'onerror', handled: false }
      };
    }
  }

  static parseStackString(stack: string) {
    const lines = stack.split('\n').filter(line => line.trim());
    const frames = lines.map(line => {
      const match = line.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/) ||
                   line.match(/at\s+(.+?):(\d+):(\d+)/) ||
                   line.match(/at\s+(.+?)\s+\((.+?)\)/);
      
      if (match) {
        return {
          filename: match[2] || match[1],
          function: match[1],
          lineno: parseInt(match[3] || match[2]) || undefined,
          colno: parseInt(match[4] || match[3]) || undefined,
          in_app: this.isInAppFrame(match[2] || match[1]),
          abs_path: match[2] || match[1]
        };
      }
      return {
        filename: line,
        function: 'unknown',
        in_app: false
      };
    }).reverse();

    return {
      type: 'Error',
      value: 'Unhandled Error',
      stacktrace: { frames },
      mechanism: { type: 'onerror', handled: false }
    };
  }

  static isInAppFrame(filename: string) {
    return !!filename && !(
      filename.includes('node_modules') ||
      filename.includes('chrome-extension://') ||
      filename.includes('moz-extension://') ||
      filename.includes('safari-extension://') ||
      filename.includes('about:') ||
      filename.includes('chrome://') ||
      filename.includes('moz://')
    );
  }
}

// ContextCollector class (simplified)
class ContextCollector {
  static getRuntimeContext() {
    return {
      name: 'javascript',
      version: this.getJavaScriptVersion()
    };
  }

  static getOSContext() {
    const ua = navigator.userAgent;
    if (ua.includes('Windows')) {
      return { name: 'Windows', version: this.extractWindowsVersion(ua) };
    } else if (ua.includes('Mac OS X')) {
      return { name: 'macOS', version: this.extractMacOSVersion(ua) };
    } else if (ua.includes('Linux')) {
      return { name: 'Linux', version: 'Unknown' };
    } else if (ua.includes('Android')) {
      return { name: 'Android', version: this.extractAndroidVersion(ua) };
    } else if (ua.includes('iPhone') || ua.includes('iPad')) {
      return { name: 'iOS', version: this.extractIOSVersion(ua) };
    }
    return { name: 'Unknown', version: 'Unknown' };
  }

  static getBrowserContext() {
    const ua = navigator.userAgent;
    if (ua.includes('Chrome') && !ua.includes('Edge')) {
      return { name: 'Chrome', version: this.extractChromeVersion(ua), user_agent: ua };
    } else if (ua.includes('Firefox')) {
      return { name: 'Firefox', version: this.extractFirefoxVersion(ua), user_agent: ua };
    } else if (ua.includes('Safari') && !ua.includes('Chrome')) {
      return { name: 'Safari', version: this.extractSafariVersion(ua), user_agent: ua };
    } else if (ua.includes('Edge')) {
      return { name: 'Edge', version: this.extractEdgeVersion(ua), user_agent: ua };
    }
    return { name: 'Unknown', version: 'Unknown', user_agent: ua };
  }

  static getTelegramContext() {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      return {
        version: tg.version || 'Unknown',
        platform: tg.platform || 'Unknown',
        init_data: tg.initData || undefined,
        user_id: tg.initDataUnsafe?.user?.id?.toString() || undefined,
        username: tg.initDataUnsafe?.user?.username || undefined
      };
    }
    return null;
  }

  static getJavaScriptVersion() {
    const ua = navigator.userAgent;
    if (ua.includes('Chrome')) {
      const match = ua.match(/Chrome\/(\d+)/);
      return match ? `V8 ${match[1]}` : 'V8 Unknown';
    } else if (ua.includes('Firefox')) {
      const match = ua.match(/Firefox\/(\d+)/);
      return match ? `SpiderMonkey ${match[1]}` : 'SpiderMonkey Unknown';
    } else if (ua.includes('Safari')) {
      const match = ua.match(/Version\/(\d+)/);
      return match ? `JavaScriptCore ${match[1]}` : 'JavaScriptCore Unknown';
    }
    return 'Unknown';
  }

  static extractWindowsVersion(ua: string) {
    const match = ua.match(/Windows NT (\d+\.\d+)/);
    if (match) {
      const version = match[1];
      const versions: { [key: string]: string } = {
        '10.0': '10',
        '6.3': '8.1',
        '6.2': '8',
        '6.1': '7',
        '6.0': 'Vista',
        '5.2': 'XP'
      };
      return versions[version] || version;
    }
    return 'Unknown';
  }

  static extractMacOSVersion(ua: string) {
    const match = ua.match(/Mac OS X (\d+[._]\d+)/);
    return match ? match[1].replace('_', '.') : 'Unknown';
  }

  static extractAndroidVersion(ua: string) {
    const match = ua.match(/Android (\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  static extractIOSVersion(ua: string) {
    const match = ua.match(/OS (\d+[._]\d+)/);
    return match ? match[1].replace('_', '.') : 'Unknown';
  }

  static extractChromeVersion(ua: string) {
    const match = ua.match(/Chrome\/(\d+\.\d+\.\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  static extractFirefoxVersion(ua: string) {
    const match = ua.match(/Firefox\/(\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  static extractSafariVersion(ua: string) {
    const match = ua.match(/Version\/(\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  static extractEdgeVersion(ua: string) {
    const match = ua.match(/Edge\/(\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }
}

// HttpTransport class (simplified)
class HttpTransport {
  private dsn: string;
  private maxRetries: number;
  private retryDelay: number;

  constructor(dsn: string, maxRetries: number = 3, retryDelay: number = 1000) {
    this.dsn = dsn;
    this.maxRetries = maxRetries;
    this.retryDelay = retryDelay;
  }

  async send(event: ErrorEvent) {
    const url = this.parseDSN(this.dsn);
    // Transform event to match backend API format
    const backendEvent = {
      project_id: event.project_id,
      event_type: 'error',
      level: event.level,
      message: this.extractMessage(event),
      exception_type: this.extractExceptionType(event),
      stack_trace: this.extractStackTrace(event),
      context: this.extractContext(event),
      user_id: event.user?.id || null,
      session_id: event.session_id || null,
      url: event.request?.url || window.location.href,
      user_agent: navigator.userAgent,
      timestamp: new Date(event.timestamp).toISOString()
    };
    
    const body = JSON.stringify(backendEvent);
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telescope-SDK': 'telescope-js/0.1.0'
          },
          body: body
        });

        if (response.ok) {
          return;
        }

        if (response.status >= 400 && response.status < 500) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * Math.pow(2, attempt));
        }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error('Failed to send event after all retries');
  }

  parseDSN(dsn: string) {
    try {
      const url = new URL(dsn);
      return `${url.protocol}//${url.host}${url.pathname}`;
    } catch (error) {
      throw new Error(`Invalid DSN: ${dsn}`);
    }
  }

  extractMessage(event: ErrorEvent): string {
    if (event.exception?.values?.[0]?.value) {
      return event.exception.values[0].value;
    }
    if (event.message) {
      return event.message;
    }
    return 'Unknown error';
  }

  extractExceptionType(event: ErrorEvent): string | null {
    if (event.exception?.values?.[0]?.type) {
      return event.exception.values[0].type;
    }
    return null;
  }

  extractStackTrace(event: ErrorEvent): any | null {
    if (event.exception?.values?.[0]?.stacktrace?.frames) {
      // Return the structured JSON format instead of converting to string
      return {
        frames: event.exception.values[0].stacktrace.frames.map((frame: any) => {
          // Parse the context_line if it exists and contains stack trace info
          let contextLine = frame.context ? frame.context.join('\n') : undefined;
          let functionName = frame.function || 'unknown';
          let filename = frame.filename || 'unknown';
          let lineno = frame.lineno || 0;
          let colno = frame.colno || 0;

          // If we have a context_line that looks like a stack trace, try to parse it
          if (contextLine && contextLine.includes(' at ')) {
            const stackMatch = contextLine.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/) || 
                             contextLine.match(/at\s+(.+?):(\d+):(\d+)/) ||
                             contextLine.match(/at\s+(.+?)\s+\((.+?)\)/);
            
            if (stackMatch) {
              functionName = stackMatch[1] || 'unknown';
              filename = stackMatch[2] || stackMatch[1] || 'unknown';
              lineno = parseInt(stackMatch[3] || stackMatch[2]) || 0;
              colno = parseInt(stackMatch[4] || stackMatch[3]) || 0;
            }
          }

          return {
            function: functionName,
            filename: filename,
            lineno: lineno,
            colno: colno,
            context_line: contextLine,
            in_app: frame.in_app || false,
            abs_path: frame.abs_path,
            vars: frame.vars,
            module: frame.module
          };
        })
      };
    }
    return null;
  }

  extractContext(event: ErrorEvent): any {
    const context: any = {
      platform: event.platform,
      sdk: event.sdk,
      breadcrumbs: event.breadcrumbs
    };

    if (event.extra) {
      Object.assign(context, event.extra);
    }

    if (event.tags) {
      context.tags = event.tags;
    }

    return context;
  }

  delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ConsoleTransport class (simplified)
class ConsoleTransport {
  async send(event: ErrorEvent) {
    console.group(`🔭 Telescope Error Event: ${event.event_id}`);
    console.log('Level:', event.level);
    console.log('Timestamp:', new Date(event.timestamp).toISOString());
    
    if (event.exception?.values) {
      console.group('Exceptions:');
      event.exception.values.forEach((exception, index) => {
        console.log(`Exception ${index + 1}:`, {
          type: exception.type,
          value: exception.value,
          stacktrace: exception.stacktrace
        });
      });
      console.groupEnd();
    }

    if (event.breadcrumbs && event.breadcrumbs.length > 0) {
      console.group('Breadcrumbs:');
      event.breadcrumbs.forEach((breadcrumb, index) => {
        console.log(`Breadcrumb ${index + 1}:`, breadcrumb);
      });
      console.groupEnd();
    }

    if (event.context) {
      console.group('Context:');
      console.log('Runtime:', event.context.runtime);
      console.log('OS:', event.context.os);
      console.log('Browser:', event.context.browser);
      if (event.context.telegram) {
        console.log('Telegram:', event.context.telegram);
      }
      console.groupEnd();
    }

    if (event.tags && Object.keys(event.tags).length > 0) {
      console.log('Tags:', event.tags);
    }

    if (event.extra && Object.keys(event.extra).length > 0) {
      console.log('Extra:', event.extra);
    }

    console.groupEnd();
  }
}

// BreadcrumbManager class (simplified)
class BreadcrumbManager {
  private breadcrumbs: any[] = [];
  private maxBreadcrumbs: number;

  constructor(maxBreadcrumbs: number = 50) {
    this.breadcrumbs = [];
    this.maxBreadcrumbs = maxBreadcrumbs;
  }

  add(breadcrumb: any) {
    const enrichedBreadcrumb = {
      ...breadcrumb,
      timestamp: Date.now()
    };
    
    this.breadcrumbs.push(enrichedBreadcrumb);
    
    if (this.breadcrumbs.length > this.maxBreadcrumbs) {
      this.breadcrumbs = this.breadcrumbs.slice(-this.maxBreadcrumbs);
    }
  }

  getBreadcrumbs() {
    return [...this.breadcrumbs];
  }

  clear() {
    this.breadcrumbs = [];
  }

  addConsole(level: string, message: string, data: any) {
    this.add({
      type: 'console',
      category: 'console',
      level: level,
      message: message,
      data: data
    });
  }

  addError(error: Error) {
    this.add({
      type: 'error',
      category: 'error',
      level: 'error',
      message: error.message,
      data: {
        name: error.name,
        stack: error.stack
      }
    });
  }
}

// Main Telescope class (simplified)
class Telescope {
  private isInitialized: boolean = false;
  private config: TelescopeConfig;
  private breadcrumbManager: BreadcrumbManager;
  private transport: HttpTransport | ConsoleTransport;
  private projectId: string;

  constructor(config: TelescopeConfig) {
    this.isInitialized = false;
    this.config = {
      environment: 'production',
      debug: false,
      maxBreadcrumbs: 50,
      sampleRate: 1,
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
        maxDuration: 300000,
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
      ...config
    };
    
    // Extract project ID from DSN or config
    this.projectId = this.extractProjectIdFromDSN(config.dsn || '') || 'unknown';

    this.breadcrumbManager = new BreadcrumbManager(this.config.maxBreadcrumbs);
    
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

  initialize() {
    if (this.isInitialized) return;

    this.setupGlobalErrorHandlers();
    this.setupConsoleInterception();
    this.setupUnhandledRejectionHandler();

    this.isInitialized = true;
    
    if (this.config.debug) {
      console.log('🔭 Telescope initialized with enhanced features');
    }
  }

  setupGlobalErrorHandlers() {
    window.addEventListener('error', (event) => {
      this.captureException(event.error || new Error(event.message), {
        extra: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        }
      });
    });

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

  setupConsoleInterception() {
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

  setupUnhandledRejectionHandler() {
    // Already handled in setupGlobalErrorHandlers
  }

  async captureException(error: Error, options: any = {}) {
    try {
      if (Math.random() > this.config.sampleRate!) {
        return;
      }

      const parsedError = await StackTraceParser.parseError(error, this.config.stackTrace);
      
      const event: ErrorEvent = {
        event_id: this.generateEventId(),
        timestamp: Date.now(),
        level: 'error',
        platform: 'javascript',
        project_id: this.projectId,
        sdk: {
          name: 'telescope-js',
          version: '0.1.0'
        },
        exception: {
          values: [parsedError]
        },
        breadcrumbs: this.breadcrumbManager.getBreadcrumbs(),
        context: {
          runtime: ContextCollector.getRuntimeContext(),
          os: ContextCollector.getOSContext(),
          browser: ContextCollector.getBrowserContext(),
          telegram: ContextCollector.getTelegramContext() || undefined
        },
        extra: {
          ...options?.extra
        },
        ...options
      };

      if (this.config.beforeSend) {
        const processedEvent = this.config.beforeSend(event);
        if (processedEvent === null) {
          return;
        }
        Object.assign(event, processedEvent);
      }

      this.breadcrumbManager.addError(error);
      await this.transport.send(event);

      if (this.config.debug) {
        console.log('🔭 Error captured:', event.event_id);
      }
    } catch (error) {
      if (this.config.debug) {
        console.error('🔭 Failed to capture error:', error);
      }
    }
  }

  async captureMessage(message: string, level: string = 'info', options: any = {}) {
    try {
      if (Math.random() > this.config.sampleRate!) {
        return;
      }

      const event: ErrorEvent = {
        event_id: this.generateEventId(),
        timestamp: Date.now(),
        level: level,
        platform: 'javascript',
        project_id: this.projectId,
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
          message: message,
          ...options?.extra
        },
        ...options
      };

      if (this.config.beforeSend) {
        const processedEvent = this.config.beforeSend(event);
        if (processedEvent === null) {
          return;
        }
        Object.assign(event, processedEvent);
      }

      this.breadcrumbManager.addConsole(level, message, {});
      await this.transport.send(event);

      if (this.config.debug) {
        console.log('🔭 Message captured:', event.event_id);
      }
    } catch (error) {
      if (this.config.debug) {
        console.error('🔭 Failed to capture message:', error);
      }
    }
  }

  addBreadcrumb(breadcrumb: any) {
    this.breadcrumbManager.add(breadcrumb);
  }

  setUser(user: User) {
    this.addBreadcrumb({
      type: 'user',
      category: 'user',
      message: `User set: ${user.id || user.username || 'anonymous'}`,
      data: user
    });
  }

  setTag(key: string, value: string) {
    this.addBreadcrumb({
      type: 'custom',
      category: 'tag',
      message: `Tag set: ${key}=${value}`,
      data: { key, value }
    });
  }

  setContext(key: string, context: any) {
    this.addBreadcrumb({
      type: 'custom',
      category: 'context',
      message: `Context set: ${key}`,
      data: { key, context }
    });
  }

  clearBreadcrumbs() {
    this.breadcrumbManager.clear();
  }

  generateEventId() {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  extractProjectIdFromDSN(dsn: string): string | null {
    try {
      const url = new URL(dsn);
      return url.searchParams.get('project') || url.searchParams.get('p') || null;
    } catch (e) {
      return null;
    }
  }

  getConfig() {
    return { ...this.config };
  }

  isReady() {
    return this.isInitialized;
  }
}

// Global instance
let globalTelescope: Telescope | null = null;

// Public API functions
function init(config: TelescopeConfig) {
  if (globalTelescope) {
    console.warn('🔭 Telescope already initialized');
    return globalTelescope;
  }
  
  globalTelescope = new Telescope(config);
  return globalTelescope;
}

function getCurrentScope() {
  return globalTelescope;
}

function captureException(error: Error, options?: any) {
  if (globalTelescope) {
    return globalTelescope.captureException(error, options);
  } else {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return Promise.resolve();
  }
}

function captureMessage(message: string, level?: string, options?: any) {
  if (globalTelescope) {
    return globalTelescope.captureMessage(message, level, options);
  } else {
    console.warn('🔭 Telescope not initialized. Call init() first.');
    return Promise.resolve();
  }
}

function addBreadcrumb(breadcrumb: any) {
  if (globalTelescope) {
    globalTelescope.addBreadcrumb(breadcrumb);
  } else {
    console.warn('🔭 Telescope not initialized. Call init() first.');
  }
}

function setUser(user: User) {
  if (globalTelescope) {
    globalTelescope.setUser(user);
  } else {
    console.warn('🔭 Telescope not initialized. Call init() first.');
  }
}

function setTag(key: string, value: string) {
  if (globalTelescope) {
    globalTelescope.setTag(key, value);
  } else {
    console.warn('🔭 Telescope not initialized. Call init() first.');
  }
}

function setContext(key: string, context: any) {
  if (globalTelescope) {
    globalTelescope.setContext(key, context);
  } else {
    console.warn('🔭 Telescope not initialized. Call init() first.');
  }
}

// Auto-initialization code
interface AutoInitConfig {
  dsn?: string;
  environment?: string;
  debug?: boolean;
  projectId?: string;
  endpoint?: string;
}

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
    maxDuration: 300000,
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

function extractProjectIdFromScript(): string | null {
  const scripts = document.getElementsByTagName('script');
  
  for (let i = 0; i < scripts.length; i++) {
    const script = scripts[i];
    const src = script.src;
    
    if (src && src.includes('telescope')) {
      try {
        const url = new URL(src);
        const params = url.searchParams;
        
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

function extractConfigFromScript(): AutoInitConfig {
  const scripts = document.getElementsByTagName('script');
  
  for (let i = 0; i < scripts.length; i++) {
    const script = scripts[i];
    const src = script.src;
    
    if (src && src.includes('telescope')) {
      const config: AutoInitConfig = {};
      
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

function buildDSN(projectId: string, endpoint?: string): string {
  const baseEndpoint = endpoint || 'http://localhost:8080';
  return `${baseEndpoint}/api/v1/events`;
}

function autoInit(): void {
  try {
    const projectIdFromUrl = extractProjectIdFromScript();
    const scriptConfig = extractConfigFromScript();
    const projectId = projectIdFromUrl || scriptConfig.projectId;
    
    if (!projectId) {
      console.warn('🔭 Telescope: No project ID found in script tag. Please add ?project=your-project-id to the script src or data-project-id attribute.');
      return;
    }
    
    const config: TelescopeConfig = {
      ...DEFAULT_CONFIG,
      dsn: buildDSN(projectId, scriptConfig.endpoint) + `?project=${projectId}`,
      environment: scriptConfig.environment || DEFAULT_CONFIG.environment || 'production',
      debug: scriptConfig.debug || DEFAULT_CONFIG.debug || false
    } as TelescopeConfig;
    
    const telescope = init(config);
    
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

// Make Telescope available globally for script tag usage
declare global {
  interface Window {
    Telescope: typeof Telescope;
    telescope: typeof Telescope;
  }
}

// Export for global access
if (typeof window !== 'undefined') {
  window.Telescope = Telescope;
  window.telescope = Telescope;
}

// Export for manual initialization if needed
export { Telescope, init, getCurrentScope, captureException, captureMessage, addBreadcrumb, setUser, setTag, setContext, autoInit, extractProjectIdFromScript, extractConfigFromScript };
