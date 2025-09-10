import { useEffect, useCallback, useRef, useState } from 'react';
import { 
  init, 
  captureException, 
  captureMessage, 
  addBreadcrumb,
  getPerformanceMetrics,
  measurePerformance,
  measurePerformanceAsync,
  startSessionReplay,
  stopSessionReplay,
  getSessionEvents,
  isOffline,
  getOfflineQueueSize
} from '../index';
import { TelescopeConfig, ErrorEvent, LogLevel } from '../types';

// Hook for initializing Telescope
export function useTelescope(config: TelescopeConfig) {
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!isInitialized.current) {
      init(config);
      isInitialized.current = true;
    }
  }, [config]);

  return {
    isInitialized: isInitialized.current
  };
}

// Hook for error boundary integration
export function useErrorHandler() {
  const handleError = useCallback((error: Error, errorInfo?: any) => {
    captureException(error, {
      extra: {
        componentStack: errorInfo?.componentStack,
        errorBoundary: true
      }
    });
  }, []);

  return { handleError };
}

// Hook for performance monitoring
export function usePerformanceMonitoring() {
  const metrics = getPerformanceMetrics();

  const measure = useCallback(<T>(name: string, fn: () => T): T => {
    return measurePerformance(name, fn);
  }, []);

  const measureAsync = useCallback(<T>(name: string, fn: () => Promise<T>): Promise<T> => {
    return measurePerformanceAsync(name, fn);
  }, []);

  return {
    metrics,
    measure,
    measureAsync
  };
}

// Hook for session replay
export function useSessionReplay() {
  const startRecording = useCallback(() => {
    startSessionReplay();
  }, []);

  const stopRecording = useCallback(() => {
    stopSessionReplay();
  }, []);

  const getEvents = useCallback(() => {
    return getSessionEvents();
  }, []);

  return {
    startRecording,
    stopRecording,
    getEvents
  };
}

// Hook for offline status
export function useOfflineStatus() {
  const [isOfflineStatus, setIsOfflineStatus] = useState(isOffline());
  const [queueSize, setQueueSize] = useState(getOfflineQueueSize());

  useEffect(() => {
    const updateStatus = () => {
      setIsOfflineStatus(isOffline());
      setQueueSize(getOfflineQueueSize());
    };

    // Update status periodically
    const interval = setInterval(updateStatus, 1000);

    // Listen for online/offline events
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
    };
  }, []);

  return {
    isOffline: isOfflineStatus,
    queueSize
  };
}

// Hook for breadcrumb tracking
export function useBreadcrumb() {
  const addBreadcrumb = useCallback((breadcrumb: Parameters<typeof addBreadcrumb>[0]) => {
    addBreadcrumb(breadcrumb);
  }, []);

  return { addBreadcrumb };
}

// Hook for custom error capture
export function useErrorCapture() {
  const captureError = useCallback((error: Error, context?: Partial<ErrorEvent>) => {
    captureException(error, context);
  }, []);

  const captureCustomMessage = useCallback((message: string, level: LogLevel = 'info', context?: Partial<ErrorEvent>) => {
    captureMessage(message, level, context);
  }, []);

  return {
    captureError,
    captureMessage: captureCustomMessage
  };
}

// Hook for user tracking
export function useUserTracking() {
  const setUser = useCallback((user: { id?: string; username?: string; email?: string }) => {
    // This would need to be implemented in the main telescope module
    addBreadcrumb({
      type: 'user',
      category: 'user',
      message: `User set: ${user.id || user.username || 'anonymous'}`,
      data: user
    });
  }, []);

  return { setUser };
}

// Hook for component lifecycle tracking
export function useComponentTracking(componentName: string) {
  useEffect(() => {
    addBreadcrumb({
      type: 'custom',
      category: 'component',
      message: `Component mounted: ${componentName}`,
      data: { component: componentName }
    });

    return () => {
      addBreadcrumb({
        type: 'custom',
        category: 'component',
        message: `Component unmounted: ${componentName}`,
        data: { component: componentName }
      });
    };
  }, [componentName]);
}

// Hook for route tracking
export function useRouteTracking() {
  useEffect(() => {
    const handleRouteChange = () => {
      addBreadcrumb({
        type: 'navigation',
        category: 'navigation',
        message: `Route changed to: ${window.location.pathname}`,
        data: {
          pathname: window.location.pathname,
          search: window.location.search,
          hash: window.location.hash
        }
      });
    };

    // Track initial route
    handleRouteChange();

    // Track route changes (for SPA)
    window.addEventListener('popstate', handleRouteChange);

    return () => {
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);
}

// Hook for API call tracking
export function useApiTracking() {
  const trackApiCall = useCallback((url: string, method: string, status?: number, duration?: number) => {
    addBreadcrumb({
      type: 'http',
      category: 'api',
      message: `${method} ${url}${status ? ` - ${status}` : ''}`,
      data: {
        url,
        method,
        status,
        duration
      }
    });
  }, []);

  return { trackApiCall };
}

// Hook for form tracking
export function useFormTracking(formName: string) {
  const trackFormSubmit = useCallback((data: any) => {
    addBreadcrumb({
      type: 'user',
      category: 'form',
      message: `Form submitted: ${formName}`,
      data: {
        form: formName,
        fields: Object.keys(data)
      }
    });
  }, [formName]);

  const trackFormError = useCallback((error: any) => {
    addBreadcrumb({
      type: 'error',
      category: 'form',
      message: `Form error in ${formName}`,
      data: {
        form: formName,
        error: error.message || error
      }
    });
  }, [formName]);

  return {
    trackFormSubmit,
    trackFormError
  };
}
