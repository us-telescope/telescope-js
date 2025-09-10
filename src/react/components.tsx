import React, { Component, ErrorInfo, ReactNode } from 'react';
import { captureException } from '../index';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showErrorUI?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

export class TelescopeErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Capture the error with Telescope
    captureException(error, {
      extra: {
        componentStack: errorInfo.componentStack,
        errorBoundary: true,
        errorBoundaryProps: this.props
      }
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    this.setState({
      error,
      errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      if (this.props.showErrorUI) {
        return (
          <div style={{
            padding: '20px',
            border: '1px solid #e74c3c',
            borderRadius: '4px',
            backgroundColor: '#fdf2f2',
            color: '#721c24',
            fontFamily: 'monospace'
          }}>
            <h3>Something went wrong</h3>
            <details>
              <summary>Error details</summary>
              <pre>{this.state.error?.stack}</pre>
            </details>
          </div>
        );
      }

      return null;
    }

    return this.props.children;
  }
}

// Performance monitoring component
interface PerformanceMonitorProps {
  children: ReactNode;
  componentName: string;
  measureRender?: boolean;
  measureMount?: boolean;
}

export function TelescopePerformanceMonitor({ 
  children, 
  componentName, 
  measureRender = true,
  measureMount = true 
}: PerformanceMonitorProps) {
  const renderStartTime = React.useRef<number>(0);

  React.useEffect(() => {
    if (measureMount) {
      const mountTime = performance.now();
      // This would integrate with the performance monitoring
      console.log(`Component ${componentName} mounted in ${mountTime}ms`);
    }
  }, [componentName, measureMount]);

  React.useLayoutEffect(() => {
    if (measureRender) {
      renderStartTime.current = performance.now();
    }
  });

  React.useEffect(() => {
    if (measureRender && renderStartTime.current > 0) {
      const renderTime = performance.now() - renderStartTime.current;
      console.log(`Component ${componentName} rendered in ${renderTime}ms`);
    }
  });

  return <>{children}</>;
}

// Offline indicator component
interface OfflineIndicatorProps {
  children?: ReactNode;
  showIndicator?: boolean;
}

export function TelescopeOfflineIndicator({ 
  children, 
  showIndicator = true 
}: OfflineIndicatorProps) {
  const [isOffline, setIsOffline] = React.useState(!navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOffline && showIndicator) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        backgroundColor: '#f39c12',
        color: 'white',
        padding: '8px',
        textAlign: 'center',
        zIndex: 9999
      }}>
        ⚠️ You're offline. Errors are being queued and will be sent when connection is restored.
      </div>
    );
  }

  return <>{children}</>;
}

// Session replay control component
interface SessionReplayControlProps {
  onStart?: () => void;
  onStop?: () => void;
  onEventsChange?: (events: any[]) => void;
}

export function TelescopeSessionReplayControl({ 
  onStart, 
  onStop, 
  onEventsChange 
}: SessionReplayControlProps) {
  const [isRecording, setIsRecording] = React.useState(false);
  const [eventCount, setEventCount] = React.useState(0);

  const handleStart = () => {
    // This would integrate with the session replay module
    setIsRecording(true);
    onStart?.();
  };

  const handleStop = () => {
    setIsRecording(false);
    onStop?.();
  };

  React.useEffect(() => {
    if (isRecording) {
      const interval = setInterval(() => {
        // This would get events from the session replay module
        setEventCount(prev => prev + 1);
        onEventsChange?.([]);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [isRecording, onEventsChange]);

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      backgroundColor: 'white',
      border: '1px solid #ccc',
      borderRadius: '8px',
      padding: '10px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      zIndex: 1000
    }}>
      <div style={{ marginBottom: '10px' }}>
        <strong>Session Replay</strong>
        {isRecording && <span style={{ color: 'red' }}> ● Recording</span>}
      </div>
      <div style={{ marginBottom: '10px' }}>
        Events: {eventCount}
      </div>
      <div>
        {!isRecording ? (
          <button 
            onClick={handleStart}
            style={{
              backgroundColor: '#e74c3c',
              color: 'white',
              border: 'none',
              padding: '5px 10px',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Start Recording
          </button>
        ) : (
          <button 
            onClick={handleStop}
            style={{
              backgroundColor: '#27ae60',
              color: 'white',
              border: 'none',
              padding: '5px 10px',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Stop Recording
          </button>
        )}
      </div>
    </div>
  );
}

// Performance metrics display component
interface PerformanceMetricsProps {
  showMetrics?: boolean;
  updateInterval?: number;
}

export function TelescopePerformanceMetrics({ 
  showMetrics = true, 
  updateInterval = 1000 
}: PerformanceMetricsProps) {
  const [metrics, setMetrics] = React.useState<any>({});

  React.useEffect(() => {
    if (!showMetrics) return;

    const updateMetrics = () => {
      // This would get metrics from the performance monitoring module
      setMetrics({
        lcp: Math.random() * 1000,
        fid: Math.random() * 100,
        cls: Math.random() * 0.1,
        fcp: Math.random() * 500
      });
    };

    updateMetrics();
    const interval = setInterval(updateMetrics, updateInterval);

    return () => clearInterval(interval);
  }, [showMetrics, updateInterval]);

  if (!showMetrics) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      right: '20px',
      backgroundColor: 'white',
      border: '1px solid #ccc',
      borderRadius: '8px',
      padding: '10px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      zIndex: 1000,
      fontFamily: 'monospace',
      fontSize: '12px'
    }}>
      <div style={{ marginBottom: '5px', fontWeight: 'bold' }}>Performance Metrics</div>
      <div>LCP: {metrics.lcp?.toFixed(2)}ms</div>
      <div>FID: {metrics.fid?.toFixed(2)}ms</div>
      <div>CLS: {metrics.cls?.toFixed(3)}</div>
      <div>FCP: {metrics.fcp?.toFixed(2)}ms</div>
    </div>
  );
}
