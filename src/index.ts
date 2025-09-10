// Main exports
export { 
  Telescope, 
  init, 
  getCurrentScope, 
  captureException, 
  captureMessage, 
  addBreadcrumb, 
  setUser, 
  setTag, 
  setContext,
  // Performance monitoring
  getPerformanceMetrics,
  measurePerformance,
  measurePerformanceAsync,
  markPerformance,
  // Session replay
  startSessionReplay,
  stopSessionReplay,
  getSessionEvents,
  // Offline support
  isOffline,
  getOfflineQueueSize,
  processOfflineQueue
} from './telescope';

// Type exports
export type {
  TelescopeConfig,
  ErrorEvent,
  Exception,
  StackFrame,
  Breadcrumb,
  User,
  RuntimeContext,
  OSContext,
  BrowserContext,
  TelegramContext,
  LogLevel
} from './types';

// Transport exports
export { HttpTransport } from './transport/http';
export { ConsoleTransport } from './transport/console';

// Utility exports
export { StackTraceParser } from './utils/stacktrace';
export { ContextCollector } from './utils/context';
export { BreadcrumbManager } from './breadcrumb';
export { PerformanceMonitor } from './utils/performance';
export { SessionReplay } from './utils/session-replay';
export { OfflineManager } from './utils/offline';

// React integration (optional - requires React to be installed)
// export * from './react';

// Default export for convenience
export { Telescope as default } from './telescope';
