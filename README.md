# 🔭 Telescope

A Sentry-like error monitoring and logging system specifically designed for Telegram Mini Apps. Telescope helps you capture, track, and analyze errors in your JavaScript/TypeScript applications with detailed stack traces, context information, and breadcrumbs.

## Features

- 🚨 **Error Capture**: Automatic and manual error capturing with detailed stack traces
- 📝 **Message Logging**: Capture custom messages with different severity levels
- 🍞 **Breadcrumbs**: Track user actions and application flow
- 🌐 **Context Collection**: Automatic collection of runtime, OS, browser, and Telegram context
- 📦 **Multiple Formats**: NPM package, CDN bundle, or script tag integration
- 🔧 **Configurable**: Flexible configuration options for different environments
- 🧪 **TypeScript Support**: Full TypeScript support with type definitions
- 🎯 **Telegram Mini App Ready**: Specialized for Telegram Mini App environments

## Installation

### NPM Package

```bash
npm install telescope
```

### CDN Bundle

```html
<script src="https://cdn.telescope.dev/telescope.min.js"></script>
```

### Script Tag

```html
<script src="https://unpkg.com/telescope@latest/dist/telescope.umd.min.js"></script>
```

## Quick Start

### Basic Setup

```javascript
import { init, captureException, captureMessage } from 'telescope';

// Initialize Telescope
const telescope = init({
  dsn: 'https://your-telescope-endpoint.com/your-project-id',
  environment: 'production',
  debug: true
});

// Capture an error
try {
  // Your code here
  throw new Error('Something went wrong!');
} catch (error) {
  captureException(error);
}

// Capture a custom message
captureMessage('User performed important action', 'info');
```

### Advanced Configuration

```javascript
import { init } from 'telescope';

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

## API Reference

### Initialization

#### `init(config: TelescopeConfig): Telescope`

Initialize Telescope with the given configuration.

**Parameters:**
- `config.dsn` (string): Your Telescope DSN endpoint
- `config.environment` (string, optional): Environment name (default: 'production')
- `config.release` (string, optional): Release version
- `config.debug` (boolean, optional): Enable debug logging (default: false)
- `config.maxBreadcrumbs` (number, optional): Maximum breadcrumbs to store (default: 50)
- `config.sampleRate` (number, optional): Error sampling rate 0-1 (default: 1.0)
- `config.beforeSend` (function, optional): Event filter function
- `config.beforeBreadcrumb` (function, optional): Breadcrumb filter function

### Error Capture

#### `captureException(error: Error, context?: Partial<ErrorEvent>): Promise<void>`

Capture a JavaScript error with full stack trace.

```javascript
try {
  // Your code
} catch (error) {
  captureException(error, {
    tags: { component: 'user-auth' },
    extra: { userId: '12345' }
  });
}
```

#### `captureMessage(message: string, level?: LogLevel, context?: Partial<ErrorEvent>): Promise<void>`

Capture a custom message.

```javascript
captureMessage('User logged in successfully', 'info');
captureMessage('API request failed', 'warning', {
  tags: { endpoint: '/api/users' }
});
```

### Breadcrumbs

#### `addBreadcrumb(breadcrumb: Breadcrumb): void`

Add a breadcrumb to track user actions.

```javascript
addBreadcrumb({
  type: 'user',
  category: 'auth',
  message: 'User clicked login button',
  data: { buttonId: 'login-btn' }
});
```

### User Management

#### `setUser(user: User): void`

Set user information for context.

```javascript
setUser({
  id: '12345',
  username: 'john_doe',
  email: 'john@example.com'
});
```

#### `setTag(key: string, value: string): void`

Set a tag for filtering and grouping.

```javascript
setTag('environment', 'staging');
setTag('version', '1.2.3');
```

#### `setContext(key: string, context: any): void`

Set custom context data.

```javascript
setContext('custom', {
  feature: 'new-checkout',
  experiment: 'variant-a'
});
```

## Telegram Mini App Integration

Telescope automatically detects and captures Telegram Mini App context:

```javascript
// Telescope automatically detects:
// - Telegram WebApp version
// - Platform information
// - User data from initData
// - Mini app specific context
```

## Development

### Setup

```bash
# Install dependencies
npm install

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Build the project
npm run build

# Run in development mode
npm run dev
```

### Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test -- --coverage

# Run specific test file
npm test -- telescope.test.ts
```

## Demo

Open `demo/index.html` in your browser to see Telescope in action. The demo includes:

- Error triggering buttons
- Console output showing captured errors
- Breadcrumb tracking
- User context management

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## Roadmap

- [ ] Performance monitoring
- [ ] Network request tracking
- [ ] User session replay
- [ ] Advanced filtering and grouping
- [ ] Real-time error notifications
- [ ] Integration with popular frameworks (React, Vue, Angular)
- [ ] Mobile app support
- [ ] Advanced analytics dashboard
