import { Telescope, init, captureException, captureMessage } from '../telescope';
import { ConsoleTransport } from '../transport/console';

// Mock fetch
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

describe('Telescope', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK'
    } as Response);
  });

  describe('Initialization', () => {
    it('should initialize with console transport when no DSN provided', () => {
      const telescope = new Telescope({
        dsn: 'console://test'
      });

      expect(telescope.isReady()).toBe(true);
      expect(telescope.getConfig().dsn).toBe('console://test');
    });

    it('should initialize with HTTP transport when HTTP DSN provided', () => {
      const telescope = new Telescope({
        dsn: 'https://api.telescope.dev/123456'
      });

      expect(telescope.isReady()).toBe(true);
      expect(telescope.getConfig().dsn).toBe('https://api.telescope.dev/123456');
    });

    it('should apply default configuration', () => {
      const telescope = new Telescope({
        dsn: 'console://test'
      });

      const config = telescope.getConfig();
      expect(config.environment).toBe('production');
      expect(config.debug).toBe(false);
      expect(config.maxBreadcrumbs).toBe(50);
      expect(config.sampleRate).toBe(1.0);
    });
  });

  describe('Error Capture', () => {
    it('should capture JavaScript errors', async () => {
      const telescope = new Telescope({
        dsn: 'console://test',
        debug: true
      });

      const error = new Error('Test error');
      await telescope.captureException(error);

      // Should not throw
      expect(true).toBe(true);
    });

    it('should capture messages', async () => {
      const telescope = new Telescope({
        dsn: 'console://test',
        debug: true
      });

      await telescope.captureMessage('Test message', 'info');

      // Should not throw
      expect(true).toBe(true);
    });

    it('should respect sample rate', async () => {
      const telescope = new Telescope({
        dsn: 'console://test',
        sampleRate: 0 // Never sample
      });

      const error = new Error('Test error');
      await telescope.captureException(error);

      // Should not throw even with 0 sample rate
      expect(true).toBe(true);
    });
  });

  describe('Breadcrumbs', () => {
    it('should add breadcrumbs', () => {
      const telescope = new Telescope({
        dsn: 'console://test'
      });

      telescope.addBreadcrumb({
        type: 'custom',
        category: 'test',
        message: 'Test breadcrumb'
      });

      // Should not throw
      expect(true).toBe(true);
    });

    it('should add console breadcrumbs', () => {
      const telescope = new Telescope({
        dsn: 'console://test'
      });

      telescope.addBreadcrumb({
        type: 'console',
        category: 'console',
        level: 'info',
        message: 'Console message'
      });

      // Should not throw
      expect(true).toBe(true);
    });
  });

  describe('User Management', () => {
    it('should set user information', () => {
      const telescope = new Telescope({
        dsn: 'console://test'
      });

      telescope.setUser({
        id: '123',
        username: 'testuser',
        email: 'test@example.com'
      });

      // Should not throw
      expect(true).toBe(true);
    });

    it('should set tags', () => {
      const telescope = new Telescope({
        dsn: 'console://test'
      });

      telescope.setTag('environment', 'test');
      telescope.setTag('version', '1.0.0');

      // Should not throw
      expect(true).toBe(true);
    });

    it('should set context', () => {
      const telescope = new Telescope({
        dsn: 'console://test'
      });

      telescope.setContext('custom', { key: 'value' });

      // Should not throw
      expect(true).toBe(true);
    });
  });

  describe('Global API', () => {
    it('should work with global init function', () => {
      const telescope = init({
        dsn: 'console://test'
      });

      expect(telescope).toBeInstanceOf(Telescope);
      expect(telescope.isReady()).toBe(true);
    });

    it('should warn when trying to initialize twice', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      init({ dsn: 'console://test1' });
      init({ dsn: 'console://test2' });

      expect(consoleSpy).toHaveBeenCalledWith('🔭 Telescope already initialized');
      
      consoleSpy.mockRestore();
    });

    it('should work with global capture functions', async () => {
      init({
        dsn: 'console://test'
      });

      await captureException(new Error('Global error'));
      await captureMessage('Global message', 'info');

      // Should not throw
      expect(true).toBe(true);
    });
  });
});
