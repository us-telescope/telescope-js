export interface TelescopeConfig {
  dsn: string;
  environment?: string;
  release?: string;
  debug?: boolean;
  maxBreadcrumbs?: number;
  beforeSend?: (event: ErrorEvent) => ErrorEvent | null;
  beforeBreadcrumb?: (breadcrumb: Breadcrumb) => Breadcrumb | null;
  sampleRate?: number;
  maxRetries?: number;
  retryDelay?: number;
  
  // Advanced sampling configuration
  sampling?: {
    enabled?: boolean;
    baseRate?: number;
    levelRates?: {
      fatal?: number;
      error?: number;
      warning?: number;
      info?: number;
      debug?: number;
    };
    userSampling?: {
      enabled?: boolean;
      newUserBoost?: number;
      newUserThreshold?: number;
    };
    timeSampling?: {
      enabled?: boolean;
      businessHoursMultiplier?: number;
      businessHoursStart?: number;
      businessHoursEnd?: number;
    };
    rateLimiting?: {
      enabled?: boolean;
      maxEventsPerMinute?: number;
    };
  };
  
  // Performance monitoring
  performance?: {
    enabled?: boolean;
    webVitals?: boolean;
    resourceTiming?: boolean;
    memoryUsage?: boolean;
  };
  
  // Session replay
  sessionReplay?: {
    enabled?: boolean;
    maxDuration?: number;
    maxEvents?: number;
    privacy?: {
      maskText?: boolean;
      maskInputs?: boolean;
      blockUrls?: string[];
      blockSelectors?: string[];
    };
  };
  
  // Offline support
  offline?: {
    enabled?: boolean;
    maxQueueSize?: number;
    maxRetries?: number;
    retryDelay?: number;
  };
  
  // Enhanced stack traces
  stackTrace?: {
    sourceMaps?: boolean;
    offline?: boolean;
    maxDepth?: number;
  };
}

export interface ErrorEvent {
  event_id: string;
  timestamp: number;
  level: 'fatal' | 'error' | 'warning' | 'info' | 'debug';
  platform: 'javascript';
  sdk: {
    name: string;
    version: string;
  };
  exception?: {
    values: Exception[];
  };
  breadcrumbs?: Breadcrumb[];
  user?: User;
  tags?: Record<string, string>;
  extra?: Record<string, any>;
  context?: {
    runtime?: RuntimeContext;
    os?: OSContext;
    browser?: BrowserContext;
    telegram?: TelegramContext;
  };
}

export interface Exception {
  type: string;
  value: string;
  stacktrace?: {
    frames: StackFrame[];
  };
  mechanism?: {
    type: string;
    handled: boolean;
  };
}

export interface StackFrame {
  filename?: string;
  function?: string;
  lineno?: number;
  colno?: number;
  in_app?: boolean;
  abs_path?: string;
  context?: string[];
  vars?: Record<string, any>;
  module?: string;
}

export interface Breadcrumb {
  timestamp: number;
  type: 'http' | 'navigation' | 'user' | 'console' | 'error' | 'custom';
  category?: string;
  message?: string;
  data?: Record<string, any>;
  level?: 'fatal' | 'error' | 'warning' | 'info' | 'debug';
}

export interface User {
  id?: string;
  username?: string;
  email?: string;
  ip_address?: string;
}

export interface RuntimeContext {
  name: string;
  version: string;
}

export interface OSContext {
  name: string;
  version: string;
}

export interface BrowserContext {
  name: string;
  version: string;
  user_agent: string;
}

export interface TelegramContext {
  version: string;
  platform: string;
  init_data?: string;
  user_id?: string;
  username?: string;
}

export interface Transport {
  send(event: ErrorEvent): Promise<void>;
}

export type LogLevel = 'fatal' | 'error' | 'warning' | 'info' | 'debug';
