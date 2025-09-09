# Telescope Demo - React Example

This is a comprehensive React demo application showcasing the `@ultron.studio/telescope` error monitoring package.

## Features Demonstrated

### 🚨 Error Scenarios
- **JavaScript Errors**: Basic error throwing and catching
- **Async Errors**: Asynchronous error handling
- **Custom Errors**: Complex error scenarios with context
- **Promise Rejections**: Unhandled promise rejection handling
- **Network Errors**: Simulated HTTP request failures
- **Type Errors**: TypeError demonstrations
- **Reference Errors**: Undefined variable access
- **Range Errors**: Array size validation errors
- **Syntax Errors**: Code parsing errors

### 📝 Message & Breadcrumb Testing
- **Custom Messages**: User-defined log messages
- **Breadcrumb Tracking**: User action history
- **Counter Demo**: Interactive state management with logging

### 🔧 Advanced Features
- **Context Collection**: Automatic runtime, OS, browser detection
- **Telegram Mini App Support**: Specialized context for Telegram apps
- **Error Filtering**: Before/after hooks for event processing
- **Sample Rate Control**: Configurable error sampling
- **Retry Logic**: Automatic retry with exponential backoff

## Getting Started

### Prerequisites
- Node.js 14+ 
- npm or yarn

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd telescope/example/telescope-demo
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm start
   ```

4. **Open your browser** to `http://localhost:3000`

### Testing the Package

1. **Open Developer Tools** (F12) and go to the Console tab
2. **Click various buttons** to trigger different error scenarios
3. **Observe the console output** showing detailed error information captured by Telescope
4. **Check the stats** in the UI to see error and message counts

## Package Integration

### Basic Setup
```typescript
import { init, captureException, captureMessage } from '@ultron.studio/telescope';

// Initialize Telescope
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
}
```

### Advanced Configuration
```typescript
const telescope = init({
  dsn: 'https://api.telescope.dev/123456',
  environment: 'production',
  release: '1.0.0',
  debug: false,
  maxBreadcrumbs: 100,
  sampleRate: 1.0,
  beforeSend: (event) => {
    // Filter or modify events before sending
    if (event.exception?.values?.[0]?.value?.includes('ignore')) {
      return null; // Don't send this event
    }
    return event;
  },
  beforeBreadcrumb: (breadcrumb) => {
    // Filter or modify breadcrumbs
    return breadcrumb;
  }
});
```

## What You'll See

### Console Output
When you trigger errors, you'll see detailed console output like:
```
🔭 Telescope Error Event: abc123def456
Level: error
Timestamp: 2024-01-15T10:30:00.000Z

Exceptions:
Exception 1: {
  type: "Error",
  value: "Demo JavaScript Error #1 - This is a test error for Telescope!",
  stacktrace: {
    frames: [
      {
        filename: "App.tsx",
        function: "triggerJavaScriptError",
        lineno: 45,
        colno: 12,
        in_app: true
      }
      // ... more frames
    ]
  }
}

Breadcrumbs:
Breadcrumb 1: {
  type: "user",
  category: "action",
  message: "User clicked JavaScript Error button",
  data: { action: "javascript_error" }
}

Context:
Runtime: { name: "javascript", version: "V8 120" }
OS: { name: "macOS", version: "14.0" }
Browser: { name: "Chrome", version: "120.0.0.0", user_agent: "..." }
Telegram: { version: "6.0", platform: "web", user_id: "12345" }
```

### UI Features
- **Real-time Stats**: Error and message counters
- **Interactive Buttons**: Various error triggering scenarios
- **Visual Feedback**: Button animations and state updates
- **Code Examples**: Integration code snippets

## Package Information

- **Package**: `@ultron.studio/telescope`
- **Version**: 1.0.0
- **NPM**: https://www.npmjs.com/package/@ultron.studio/telescope
- **License**: MIT

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT License - see LICENSE file for details.