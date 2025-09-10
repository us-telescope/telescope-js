import { Breadcrumb } from '../types';

export interface SessionReplayConfig {
  enabled: boolean;
  maxDuration: number; // in milliseconds
  maxEvents: number;
  privacy: {
    maskText: boolean;
    maskInputs: boolean;
    blockUrls: string[];
    blockSelectors: string[];
  };
}

export interface SessionEvent {
  type: 'click' | 'input' | 'navigation' | 'scroll' | 'resize' | 'error';
  timestamp: number;
  data: Record<string, any>;
}

export class SessionReplay {
  private static config: SessionReplayConfig = {
    enabled: false,
    maxDuration: 300000, // 5 minutes
    maxEvents: 1000,
    privacy: {
      maskText: true,
      maskInputs: true,
      blockUrls: [],
      blockSelectors: []
    }
  };

  private static events: SessionEvent[] = [];
  private static startTime: number = 0;
  private static isRecording = false;
  private static eventListeners: Array<() => void> = [];

  static initialize(config: Partial<SessionReplayConfig> = {}): void {
    this.config = { ...this.config, ...config };
    
    if (this.config.enabled) {
      this.startRecording();
    }
  }

  static startRecording(): void {
    if (this.isRecording) return;
    
    this.isRecording = true;
    this.startTime = Date.now();
    this.events = [];
    
    this.setupEventListeners();
  }

  static stopRecording(): void {
    if (!this.isRecording) return;
    
    this.isRecording = false;
    this.removeEventListeners();
  }

  static getEvents(): SessionEvent[] {
    return [...this.events];
  }

  static getBreadcrumb(): Breadcrumb {
    return {
      timestamp: Date.now(),
      type: 'custom',
      category: 'session_replay',
      message: `Session replay: ${this.events.length} events recorded`,
      data: {
        eventCount: this.events.length,
        duration: Date.now() - this.startTime,
        events: this.events.slice(-10) // Last 10 events
      }
    };
  }

  private static setupEventListeners(): void {
    // Click events
    const clickHandler = (event: MouseEvent) => {
      this.recordEvent('click', {
        x: event.clientX,
        y: event.clientY,
        target: this.getElementInfo(event.target as Element),
        button: event.button,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey
      });
    };

    // Input events
    const inputHandler = (event: Event) => {
      const target = event.target as HTMLInputElement;
      this.recordEvent('input', {
        target: this.getElementInfo(target),
        value: this.config.privacy.maskInputs ? '[MASKED]' : target.value,
        type: target.type
      });
    };

    // Navigation events
    const navigationHandler = () => {
      this.recordEvent('navigation', {
        url: window.location.href,
        title: document.title,
        referrer: document.referrer
      });
    };

    // Scroll events (throttled)
    let scrollTimeout: number;
    const scrollHandler = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = window.setTimeout(() => {
        this.recordEvent('scroll', {
          x: window.scrollX,
          y: window.scrollY,
          maxX: document.documentElement.scrollWidth,
          maxY: document.documentElement.scrollHeight
        });
      }, 100);
    };

    // Resize events (throttled)
    let resizeTimeout: number;
    const resizeHandler = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        this.recordEvent('resize', {
          width: window.innerWidth,
          height: window.innerHeight
        });
      }, 100);
    };

    // Error events
    const errorHandler = (event: ErrorEvent) => {
      this.recordEvent('error', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error?.toString()
      });
    };

    // Add event listeners
    document.addEventListener('click', clickHandler, true);
    document.addEventListener('input', inputHandler, true);
    document.addEventListener('change', inputHandler, true);
    window.addEventListener('popstate', navigationHandler);
    window.addEventListener('pushstate', navigationHandler);
    window.addEventListener('replacestate', navigationHandler);
    window.addEventListener('scroll', scrollHandler, true);
    window.addEventListener('resize', resizeHandler);
    window.addEventListener('error', errorHandler, true);

    // Store cleanup functions
    this.eventListeners = [
      () => document.removeEventListener('click', clickHandler, true),
      () => document.removeEventListener('input', inputHandler, true),
      () => document.removeEventListener('change', inputHandler, true),
      () => window.removeEventListener('popstate', navigationHandler),
      () => window.removeEventListener('pushstate', navigationHandler),
      () => window.removeEventListener('replacestate', navigationHandler),
      () => window.removeEventListener('scroll', scrollHandler, true),
      () => window.removeEventListener('resize', resizeHandler),
      () => window.removeEventListener('error', errorHandler, true)
    ];
  }

  private static removeEventListeners(): void {
    this.eventListeners.forEach(cleanup => cleanup());
    this.eventListeners = [];
  }

  private static recordEvent(type: SessionEvent['type'], data: Record<string, any>): void {
    if (!this.isRecording) return;
    
    // Check if we should block this event
    if (this.shouldBlockEvent(data)) return;
    
    // Check limits
    if (this.events.length >= this.config.maxEvents) {
      this.events.shift(); // Remove oldest event
    }
    
    if (Date.now() - this.startTime > this.config.maxDuration) {
      this.stopRecording();
      return;
    }

    const event: SessionEvent = {
      type,
      timestamp: Date.now() - this.startTime,
      data: this.sanitizeData(data)
    };

    this.events.push(event);
  }

  private static shouldBlockEvent(data: Record<string, any>): boolean {
    // Block based on URL
    if (data.url && this.config.privacy.blockUrls.some(url => data.url.includes(url))) {
      return true;
    }

    // Block based on selector
    if (data.target?.selector && this.config.privacy.blockSelectors.some(selector => 
      data.target.selector.includes(selector)
    )) {
      return true;
    }

    return false;
  }

  private static sanitizeData(data: Record<string, any>): Record<string, any> {
    const sanitized = { ...data };
    
    // Mask sensitive text content
    if (this.config.privacy.maskText && sanitized.target?.textContent) {
      sanitized.target.textContent = this.maskText(sanitized.target.textContent);
    }
    
    // Mask input values
    if (this.config.privacy.maskInputs && sanitized.value) {
      sanitized.value = '[MASKED]';
    }
    
    return sanitized;
  }

  private static maskText(text: string): string {
    if (text.length <= 4) return '****';
    return text.substring(0, 2) + '****' + text.substring(text.length - 2);
  }

  private static getElementInfo(element: Element | null): Record<string, any> {
    if (!element) return {};

    const info: Record<string, any> = {
      tagName: element.tagName,
      id: element.id,
      className: element.className,
      textContent: element.textContent?.substring(0, 100) // Limit text content
    };

    // Get selector
    try {
      info.selector = this.getElementSelector(element);
    } catch (error) {
      info.selector = 'unknown';
    }

    // Get bounding rect
    const rect = element.getBoundingClientRect();
    info.boundingRect = {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    };

    return info;
  }

  private static getElementSelector(element: Element): string {
    if (element.id) {
      return `#${element.id}`;
    }

    if (element.className) {
      const classes = element.className.split(' ').filter(c => c.trim());
      if (classes.length > 0) {
        return `.${classes.join('.')}`;
      }
    }

    let selector = element.tagName.toLowerCase();
    let parent = element.parentElement;
    let level = 0;

    while (parent && level < 3) {
      if (parent.id) {
        selector = `#${parent.id} > ${selector}`;
        break;
      }
      if (parent.className) {
        const classes = parent.className.split(' ').filter(c => c.trim());
        if (classes.length > 0) {
          selector = `.${classes[0]} > ${selector}`;
          break;
        }
      }
      selector = `${parent.tagName.toLowerCase()} > ${selector}`;
      parent = parent.parentElement;
      level++;
    }

    return selector;
  }

  static destroy(): void {
    this.stopRecording();
    this.events = [];
  }
}
