import React, { useEffect, useState } from 'react';
import { init, captureException, captureMessage, addBreadcrumb, setUser, setTag } from '@ultron.studio/telescope';
import ErrorDemo from './ErrorDemo';
import './App.css';

// Initialize Telescope
const telescope = init({
  dsn: 'console://demo', // Using console transport for demo
  environment: 'development',
  debug: true,
  maxBreadcrumbs: 50
});

function App() {
  const [errorCount, setErrorCount] = useState(0);
  const [messageCount, setMessageCount] = useState(0);

  useEffect(() => {
    // Set up user context
    setUser({
      id: 'demo-user-123',
      username: 'telescope_demo_user',
      email: 'demo@ultron.studio'
    });

    // Set some tags
    setTag('environment', 'development');
    setTag('demo', 'true');
    setTag('version', '1.0.0');

    // Add initial breadcrumb
    addBreadcrumb({
      type: 'navigation',
      category: 'app',
      message: 'Telescope Demo App loaded',
      data: { timestamp: Date.now() }
    });

    // Capture initial message
    captureMessage('Telescope Demo App initialized successfully', 'info');
  }, []);

  const triggerJavaScriptError = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User clicked JavaScript Error button',
      data: { action: 'javascript_error' }
    });
    
    setErrorCount(prev => prev + 1);
    throw new Error(`Demo JavaScript Error #${errorCount + 1} - This is a test error for Telescope!`);
  };

  const triggerAsyncError = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User clicked Async Error button',
      data: { action: 'async_error' }
    });
    
    setErrorCount(prev => prev + 1);
    setTimeout(() => {
      throw new Error(`Demo Async Error #${errorCount + 1} - This is an async error for Telescope!`);
    }, 1000);
  };

  const triggerCustomError = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User clicked Custom Error button',
      data: { action: 'custom_error' }
    });
    
    try {
      // Simulate a complex error scenario
      const obj: any = null;
      obj.someProperty.nestedProperty = 'value';
    } catch (error) {
      captureException(error as Error, {
        tags: {
          error_type: 'custom',
          demo: 'true',
          component: 'App'
        },
        extra: {
          custom_data: 'This is custom error data from React demo',
          error_count: errorCount + 1
        }
      });
      setErrorCount(prev => prev + 1);
    }
  };

  const triggerPromiseRejection = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User clicked Promise Rejection button',
      data: { action: 'promise_rejection' }
    });
    
    setErrorCount(prev => prev + 1);
    Promise.reject(new Error(`Demo Promise Rejection #${errorCount + 1} - This is an unhandled promise rejection!`));
  };

  const captureCustomMessage = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User clicked Custom Message button',
      data: { action: 'custom_message' }
    });
    
    setMessageCount(prev => prev + 1);
    captureMessage(`Custom message #${messageCount + 1} from Telescope Demo`, 'info', {
      tags: {
        message_type: 'custom',
        demo: 'true'
      },
      extra: {
        message_count: messageCount + 1,
        timestamp: Date.now()
      }
    });
  };

  const addCustomBreadcrumb = () => {
    addBreadcrumb({
      type: 'custom',
      category: 'demo',
      message: `Custom breadcrumb #${Date.now()}`,
      data: {
        action: 'custom_breadcrumb',
        timestamp: Date.now(),
        random_value: Math.random()
      }
    });
  };

  const simulateNetworkError = () => {
    addBreadcrumb({
      type: 'http',
      category: 'network',
      message: 'Simulated network request',
      data: {
        method: 'GET',
        url: '/api/simulate-error',
        status_code: 500
      }
    });
    
    setErrorCount(prev => prev + 1);
    captureException(new Error(`Simulated Network Error #${errorCount + 1}`), {
      tags: {
        error_type: 'network',
        demo: 'true'
      },
      extra: {
        url: '/api/simulate-error',
        method: 'GET',
        status_code: 500
      }
    });
  };

  return (
    <div className="App">
      <header className="App-header">
        <div className="logo">🔭</div>
        <h1>Telescope Error Monitoring Demo</h1>
        <p className="subtitle">Professional Error Monitoring for Telegram Mini Apps</p>
        <div className="package-info">
          <code>@ultron.studio/telescope</code>
        </div>
      </header>

      <main className="App-main">
        <div className="status-section">
          <div className="status-card success">
            <h3>✅ Telescope Initialized</h3>
            <p>Error monitoring is active. Check the browser console for captured events.</p>
          </div>
          
          <div className="stats">
            <div className="stat">
              <span className="stat-number">{errorCount}</span>
              <span className="stat-label">Errors Captured</span>
            </div>
            <div className="stat">
              <span className="stat-number">{messageCount}</span>
              <span className="stat-label">Messages Sent</span>
            </div>
          </div>
        </div>

        <div className="demo-section">
          <h2>Error Scenarios</h2>
          <div className="button-grid">
            <button 
              className="demo-button error" 
              onClick={triggerJavaScriptError}
            >
              🚨 JavaScript Error
            </button>
            
            <button 
              className="demo-button error" 
              onClick={triggerAsyncError}
            >
              ⚡ Async Error
            </button>
            
            <button 
              className="demo-button error" 
              onClick={triggerCustomError}
            >
              🎯 Custom Error
            </button>
            
            <button 
              className="demo-button error" 
              onClick={triggerPromiseRejection}
            >
              🔄 Promise Rejection
            </button>
            
            <button 
              className="demo-button error" 
              onClick={simulateNetworkError}
            >
              🌐 Network Error
            </button>
          </div>
        </div>

        <div className="demo-section">
          <h2>Message & Breadcrumb Testing</h2>
          <div className="button-grid">
            <button 
              className="demo-button info" 
              onClick={captureCustomMessage}
            >
              📝 Custom Message
            </button>
            
            <button 
              className="demo-button info" 
              onClick={addCustomBreadcrumb}
            >
              🍞 Add Breadcrumb
            </button>
          </div>
        </div>

        <div className="demo-section">
          <ErrorDemo 
            onError={() => setErrorCount(prev => prev + 1)}
            onMessage={() => setMessageCount(prev => prev + 1)}
          />
        </div>

        <div className="info-section">
          <h2>How to Test</h2>
          <ol>
            <li>Click any button above to trigger different types of errors or events</li>
            <li>Open your browser's Developer Tools (F12) and check the Console tab</li>
            <li>You'll see detailed error information captured by Telescope</li>
            <li>Each error includes stack traces, context, and breadcrumbs</li>
            <li>Try different scenarios to see various error types</li>
          </ol>
        </div>

        <div className="code-section">
          <h2>Integration Code</h2>
          <pre className="code-block">
{`// Install the package
npm install @ultron.studio/telescope

// Initialize Telescope
import { init, captureException } from '@ultron.studio/telescope';

const telescope = init({
  dsn: 'https://your-telescope-endpoint.com/project-id',
  environment: 'production',
  debug: true
});

// Automatic error capture is enabled
// Manual capture:
try {
  // Your code here
} catch (error) {
  captureException(error);
}`}
          </pre>
        </div>
      </main>
    </div>
  );
}

export default App;