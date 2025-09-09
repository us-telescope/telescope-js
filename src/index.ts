// Main exports
export { Telescope, init, getCurrentScope, captureException, captureMessage, addBreadcrumb, setUser, setTag, setContext } from './telescope';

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

// Default export for convenience
export { Telescope as default } from './telescope';
