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

// Re-export the main Telescope class and functions
export { Telescope, init, getCurrentScope, captureException, captureMessage, addBreadcrumb, setUser, setTag, setContext } from './telescope';

// Include auto-initialization
import './auto-init';

// Make Telescope available globally for script tag usage
declare global {
  interface Window {
    Telescope: any;
    telescope: any;
  }
}

// Auto-initialization will run automatically when this script loads
// Users can also access Telescope via window.Telescope if needed
