import { ErrorEvent, Transport } from '../types';

export class HttpTransport implements Transport {
  private dsn: string;
  private maxRetries: number;
  private retryDelay: number;

  constructor(dsn: string, maxRetries: number = 3, retryDelay: number = 1000) {
    this.dsn = dsn;
    this.maxRetries = maxRetries;
    this.retryDelay = retryDelay;
  }

  async send(event: ErrorEvent): Promise<void> {
    const url = this.parseDSN(this.dsn);
    const payload = JSON.stringify(event);
    
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telescope-SDK': 'telescope-js/0.1.0'
          },
          body: payload
        });

        if (response.ok) {
          return; // Success
        }

        if (response.status >= 400 && response.status < 500) {
          // Client error, don't retry
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        // Server error, might retry
        lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
        
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * Math.pow(2, attempt)); // Exponential backoff
        }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error('Failed to send event after all retries');
  }

  private parseDSN(dsn: string): string {
    try {
      const url = new URL(dsn);
      return `${url.protocol}//${url.host}${url.pathname}`;
    } catch (error) {
      throw new Error(`Invalid DSN: ${dsn}`);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
