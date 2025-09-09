// Jest setup file
import 'jest';

// Mock global objects for testing
Object.defineProperty(window, 'navigator', {
  value: {
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  },
  writable: true
});

// Mock Telegram WebApp
Object.defineProperty(window, 'Telegram', {
  value: {
    WebApp: {
      version: '6.0',
      platform: 'web',
      initData: 'test_init_data',
      initDataUnsafe: {
        user: {
          id: 12345,
          username: 'testuser'
        }
      }
    }
  },
  writable: true
});

// Mock fetch for testing
global.fetch = jest.fn();

// Mock console methods to avoid noise in tests
const originalConsole = console;
global.console = {
  ...originalConsole,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn()
};
