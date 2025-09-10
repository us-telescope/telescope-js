import { ErrorEvent } from '../types';

export interface OfflineConfig {
  enabled: boolean;
  maxQueueSize: number;
  maxRetries: number;
  retryDelay: number;
  storageKey: string;
}

export class OfflineManager {
  private static config: OfflineConfig = {
    enabled: true,
    maxQueueSize: 100,
    maxRetries: 3,
    retryDelay: 1000,
    storageKey: 'telescope_offline_queue'
  };

  private static queue: ErrorEvent[] = [];
  private static isOnline = navigator.onLine;
  private static retryTimeout: number | null = null;
  private static retryCount = 0;

  static initialize(config: Partial<OfflineConfig> = {}): void {
    this.config = { ...this.config, ...config };
    
    if (this.config.enabled) {
      this.loadQueueFromStorage();
      this.setupOnlineOfflineListeners();
    }
  }

  static isConnected(): boolean {
    return this.isOnline;
  }

  static addToQueue(event: ErrorEvent): void {
    if (!this.config.enabled) return;
    
    // Add to memory queue
    this.queue.push(event);
    
    // Limit queue size
    if (this.queue.length > this.config.maxQueueSize) {
      this.queue.shift(); // Remove oldest event
    }
    
    // Save to storage
    this.saveQueueToStorage();
    
    // Try to send if online
    if (this.isOnline) {
      this.processQueue();
    }
  }

  static async processQueue(): Promise<void> {
    if (!this.isOnline || this.queue.length === 0) return;
    
    const eventsToProcess = [...this.queue];
    this.queue = [];
    
    try {
      // Process events in batches
      const batchSize = 10;
      for (let i = 0; i < eventsToProcess.length; i += batchSize) {
        const batch = eventsToProcess.slice(i, i + batchSize);
        await this.sendBatch(batch);
      }
      
      // Clear storage after successful send
      this.clearStorage();
      this.retryCount = 0;
      
    } catch (error) {
      console.warn('Telescope: Failed to process offline queue:', error);
      
      // Put events back in queue
      this.queue = [...eventsToProcess, ...this.queue];
      this.saveQueueToStorage();
      
      // Schedule retry
      this.scheduleRetry();
    }
  }

  private static async sendBatch(events: ErrorEvent[]): Promise<void> {
    // This would integrate with the actual transport
    // For now, we'll simulate the sending
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Simulate network request
        if (Math.random() > 0.1) { // 90% success rate
          resolve();
        } else {
          reject(new Error('Network error'));
        }
      }, 100);
    });
  }

  private static scheduleRetry(): void {
    if (this.retryCount >= this.config.maxRetries) {
      console.warn('Telescope: Max retries reached, giving up on offline queue');
      return;
    }
    
    this.retryCount++;
    const delay = this.config.retryDelay * Math.pow(2, this.retryCount - 1); // Exponential backoff
    
    this.retryTimeout = window.setTimeout(() => {
      this.processQueue();
    }, delay);
  }

  private static setupOnlineOfflineListeners(): void {
    const handleOnline = () => {
      this.isOnline = true;
      console.log('Telescope: Connection restored, processing offline queue');
      this.processQueue();
    };
    
    const handleOffline = () => {
      this.isOnline = false;
      console.log('Telescope: Connection lost, queuing events offline');
      
      // Clear any pending retry
      if (this.retryTimeout) {
        clearTimeout(this.retryTimeout);
        this.retryTimeout = null;
      }
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Store cleanup function
    this.cleanup = () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }

  private static cleanup: (() => void) | null = null;

  private static loadQueueFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.config.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.queue = parsed;
        }
      }
    } catch (error) {
      console.warn('Telescope: Failed to load offline queue from storage:', error);
    }
  }

  private static saveQueueToStorage(): void {
    try {
      localStorage.setItem(this.config.storageKey, JSON.stringify(this.queue));
    } catch (error) {
      console.warn('Telescope: Failed to save offline queue to storage:', error);
    }
  }

  private static clearStorage(): void {
    try {
      localStorage.removeItem(this.config.storageKey);
    } catch (error) {
      console.warn('Telescope: Failed to clear offline queue storage:', error);
    }
  }

  static getQueueSize(): number {
    return this.queue.length;
  }

  static getQueue(): ErrorEvent[] {
    return [...this.queue];
  }

  static clearQueue(): void {
    this.queue = [];
    this.clearStorage();
  }

  static destroy(): void {
    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
    
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
  }
}
