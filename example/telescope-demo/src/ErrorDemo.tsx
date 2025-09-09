import React, { useState } from 'react';
import { captureException, captureMessage, addBreadcrumb } from '@ultron.studio/telescope';

interface ErrorDemoProps {
  onError: () => void;
  onMessage: () => void;
}

const ErrorDemo: React.FC<ErrorDemoProps> = ({ onError, onMessage }) => {
  const [counter, setCounter] = useState(0);

  const triggerTypeError = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User triggered TypeError',
      data: { action: 'type_error' }
    });
    
    try {
      const obj: any = null;
      obj.property.method();
    } catch (error) {
      captureException(error as Error, {
        tags: {
          error_type: 'type_error',
          component: 'ErrorDemo'
        }
      });
      onError();
    }
  };

  const triggerReferenceError = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User triggered ReferenceError',
      data: { action: 'reference_error' }
    });
    
    try {
      // @ts-ignore - Intentionally causing reference error
      nonExistentFunction();
    } catch (error) {
      captureException(error as Error, {
        tags: {
          error_type: 'reference_error',
          component: 'ErrorDemo'
        }
      });
      onError();
    }
  };

  const triggerRangeError = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User triggered RangeError',
      data: { action: 'range_error' }
    });
    
    try {
      const arr = new Array(-1);
    } catch (error) {
      captureException(error as Error, {
        tags: {
          error_type: 'range_error',
          component: 'ErrorDemo'
        }
      });
      onError();
    }
  };

  const triggerSyntaxError = () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User triggered SyntaxError',
      data: { action: 'syntax_error' }
    });
    
    try {
      // @ts-ignore - Intentionally causing syntax error
      eval('const x = {');
    } catch (error) {
      captureException(error as Error, {
        tags: {
          error_type: 'syntax_error',
          component: 'ErrorDemo'
        }
      });
      onError();
    }
  };

  const triggerAsyncError = async () => {
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User triggered async error',
      data: { action: 'async_error' }
    });
    
    try {
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          reject(new Error('Async operation failed'));
        }, 1000);
      });
    } catch (error) {
      captureException(error as Error, {
        tags: {
          error_type: 'async_error',
          component: 'ErrorDemo'
        }
      });
      onError();
    }
  };

  const triggerFetchError = async () => {
    addBreadcrumb({
      type: 'http',
      category: 'network',
      message: 'User triggered fetch error',
      data: { action: 'fetch_error' }
    });
    
    try {
      const response = await fetch('/non-existent-endpoint');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      captureException(error as Error, {
        tags: {
          error_type: 'fetch_error',
          component: 'ErrorDemo'
        },
        extra: {
          url: '/non-existent-endpoint',
          method: 'GET'
        }
      });
      onError();
    }
  };

  const incrementCounter = () => {
    setCounter(prev => prev + 1);
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User incremented counter',
      data: { 
        action: 'increment_counter',
        counter_value: counter + 1
      }
    });
    
    captureMessage(`Counter incremented to ${counter + 1}`, 'info', {
      tags: {
        action: 'counter_increment',
        component: 'ErrorDemo'
      },
      extra: {
        counter_value: counter + 1,
        timestamp: Date.now()
      }
    });
    onMessage();
  };

  const resetCounter = () => {
    setCounter(0);
    addBreadcrumb({
      type: 'user',
      category: 'action',
      message: 'User reset counter',
      data: { 
        action: 'reset_counter',
        previous_value: counter
      }
    });
    
    captureMessage('Counter reset to 0', 'info', {
      tags: {
        action: 'counter_reset',
        component: 'ErrorDemo'
      },
      extra: {
        previous_value: counter,
        timestamp: Date.now()
      }
    });
    onMessage();
  };

  return (
    <div className="error-demo">
      <h3>Advanced Error Scenarios</h3>
      <div className="demo-grid">
        <button 
          className="demo-button error" 
          onClick={triggerTypeError}
        >
          🔧 TypeError
        </button>
        
        <button 
          className="demo-button error" 
          onClick={triggerReferenceError}
        >
          📝 ReferenceError
        </button>
        
        <button 
          className="demo-button error" 
          onClick={triggerRangeError}
        >
          📊 RangeError
        </button>
        
        <button 
          className="demo-button error" 
          onClick={triggerSyntaxError}
        >
          🔤 SyntaxError
        </button>
        
        <button 
          className="demo-button error" 
          onClick={triggerAsyncError}
        >
          ⏰ Async Error
        </button>
        
        <button 
          className="demo-button error" 
          onClick={triggerFetchError}
        >
          🌐 Fetch Error
        </button>
      </div>
      
      <div className="counter-section">
        <h4>Counter Demo: {counter}</h4>
        <div className="counter-buttons">
          <button 
            className="demo-button info" 
            onClick={incrementCounter}
          >
            ➕ Increment
          </button>
          <button 
            className="demo-button info" 
            onClick={resetCounter}
          >
            🔄 Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default ErrorDemo;
