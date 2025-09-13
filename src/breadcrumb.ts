import { Breadcrumb } from './types';

export class BreadcrumbManager {
  private breadcrumbs: Breadcrumb[] = [];
  private maxBreadcrumbs: number;

  constructor(maxBreadcrumbs: number = 50) {
    this.maxBreadcrumbs = maxBreadcrumbs;
  }

  add(breadcrumb: Omit<Breadcrumb, 'timestamp'>): void {
    const fullBreadcrumb: Breadcrumb = {
      ...breadcrumb,
      timestamp: Date.now()
    };

    this.breadcrumbs.push(fullBreadcrumb);

    // Keep only the most recent breadcrumbs
    if (this.breadcrumbs.length > this.maxBreadcrumbs) {
      this.breadcrumbs = this.breadcrumbs.slice(-this.maxBreadcrumbs);
    }
  }

  getBreadcrumbs(): Breadcrumb[] {
    return [...this.breadcrumbs];
  }

  clear(): void {
    this.breadcrumbs = [];
  }

  // Convenience methods for common breadcrumb types
  addConsole(level: 'fatal' | 'error' | 'warning' | 'info' | 'debug', message: string, data?: any): void {
    this.add({
      type: 'console',
      category: 'console',
      level,
      message,
      data
    });
  }

  addNavigation(from: string, to: string): void {
    this.add({
      type: 'navigation',
      category: 'navigation',
      message: `Navigation from ${from} to ${to}`,
      data: { from, to }
    });
  }

  addHttp(method: string, url: string, statusCode?: number, responseBody?: any): void {
    this.add({
      type: 'http',
      category: 'http',
      message: `${method} ${url}${statusCode ? ` - ${statusCode}` : ''}`,
      data: {
        method,
        url,
        status_code: statusCode,
        response_body: responseBody
      }
    });
  }

  addUser(action: string, data?: any): void {
    this.add({
      type: 'user',
      category: 'user',
      message: `User action: ${action}`,
      data
    });
  }

  addError(error: Error): void {
    this.add({
      type: 'error',
      category: 'error',
      level: 'error',
      message: error.message,
      data: {
        name: error.name,
        stack: error.stack
      }
    });
  }
}
