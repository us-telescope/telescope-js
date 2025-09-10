import StackTrace from 'stacktrace-js';
import { StackFrame, Exception } from '../types';

export class StackTraceParser {
  private static sourceMapCache = new Map<string, any>();
  private static sourceMapPromises = new Map<string, Promise<any>>();

  static async parseError(error: Error, options: {
    sourceMaps?: boolean;
    offline?: boolean;
    maxDepth?: number;
  } = {}): Promise<Exception> {
    const {
      sourceMaps = true,
      offline = false,
      maxDepth = 50
    } = options;

    try {
      // Configure StackTrace options
      const stackTraceOptions: any = {
        offline,
        maxDepth
      };

      if (sourceMaps) {
        stackTraceOptions.sourceMapCache = this.sourceMapCache;
      }

      const stackFrames = await StackTrace.fromError(error, stackTraceOptions);
      const parsedFrames: StackFrame[] = await Promise.all(
        stackFrames.map(async (frame, index) => {
          const enhancedFrame = await this.enhanceStackFrame(frame, index);
          return enhancedFrame;
        })
      );

      return {
        type: error.constructor.name || 'Error',
        value: error.message,
        stacktrace: {
          frames: parsedFrames.reverse() // Reverse to show oldest first
        },
        mechanism: {
          type: 'onerror',
          handled: false
        }
      };
    } catch (parseError) {
      // Fallback if stacktrace parsing fails
      console.warn('Telescope: Stack trace parsing failed, using fallback:', parseError);
      return {
        type: error.constructor.name || 'Error',
        value: error.message,
        mechanism: {
          type: 'onerror',
          handled: false
        }
      };
    }
  }

  private static async enhanceStackFrame(frame: any, index: number): Promise<StackFrame> {
    const enhancedFrame: StackFrame = {
      filename: frame.fileName,
      function: frame.functionName || 'anonymous',
      lineno: frame.lineNumber,
      colno: frame.columnNumber,
      in_app: this.isInAppFrame(frame.fileName),
      abs_path: frame.fileName
    };

    // Add source code context if available
    if (frame.source && frame.lineNumber) {
      enhancedFrame.context = this.extractSourceContext(frame.source, frame.lineNumber);
    }

    // Add function arguments if available
    if (frame.args && frame.args.length > 0) {
      enhancedFrame.vars = this.sanitizeFunctionArgs(frame.args);
    }

    // Add module information
    if (frame.fileName) {
      enhancedFrame.module = this.extractModuleInfo(frame.fileName);
    }

    return enhancedFrame;
  }

  private static extractSourceContext(source: string, lineNumber: number): string[] {
    const lines = source.split('\n');
    const start = Math.max(0, lineNumber - 3);
    const end = Math.min(lines.length, lineNumber + 2);
    return lines.slice(start, end);
  }

  private static sanitizeFunctionArgs(args: any[]): Record<string, any> {
    const sanitized: Record<string, any> = {};
    args.forEach((arg, index) => {
      try {
        // Sanitize sensitive data
        if (typeof arg === 'string' && this.containsSensitiveData(arg)) {
          sanitized[`arg${index}`] = '[REDACTED]';
        } else if (typeof arg === 'object' && arg !== null) {
          sanitized[`arg${index}`] = this.sanitizeObject(arg);
        } else {
          sanitized[`arg${index}`] = arg;
        }
      } catch (error) {
        sanitized[`arg${index}`] = '[Error serializing argument]';
      }
    });
    return sanitized;
  }

  private static containsSensitiveData(str: string): boolean {
    const sensitivePatterns = [
      /password/i,
      /token/i,
      /key/i,
      /secret/i,
      /auth/i,
      /credential/i
    ];
    return sensitivePatterns.some(pattern => pattern.test(str));
  }

  private static sanitizeObject(obj: any, depth = 0): any {
    if (depth > 3) return '[Max depth reached]';
    if (obj === null || typeof obj !== 'object') return obj;

    const sanitized: any = Array.isArray(obj) ? [] : {};
    for (const [key, value] of Object.entries(obj)) {
      if (this.containsSensitiveData(key)) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = this.sanitizeObject(value, depth + 1);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  }

  private static extractModuleInfo(filename: string): string | undefined {
    if (!filename) return undefined;
    
    // Extract module name from file path
    const parts = filename.split('/');
    const fileName = parts[parts.length - 1];
    const moduleName = fileName.replace(/\.[^/.]+$/, '');
    
    return moduleName;
  }

  static async parseStackString(stackString: string): Promise<Exception> {
    try {
      // Parse stack string manually since stacktrace-js doesn't have fromStack
      const lines = stackString.split('\n').filter(line => line.trim());
      const parsedFrames: StackFrame[] = lines.map((line, index) => {
        // Basic stack line parsing
        const match = line.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/) || 
                     line.match(/at\s+(.+?):(\d+):(\d+)/) ||
                     line.match(/at\s+(.+?)\s+\((.+?)\)/);
        
        if (match) {
          return {
            filename: match[2] || match[1],
            function: match[1],
            lineno: parseInt(match[3] || match[2]) || undefined,
            colno: parseInt(match[4] || match[3]) || undefined,
            in_app: this.isInAppFrame(match[2] || match[1]),
            abs_path: match[2] || match[1]
          };
        }
        
        return {
          filename: line,
          function: 'unknown',
          in_app: false
        };
      });

      return {
        type: 'Error',
        value: 'Unhandled Error',
        stacktrace: {
          frames: parsedFrames.reverse()
        },
        mechanism: {
          type: 'onerror',
          handled: false
        }
      };
    } catch (parseError) {
      return {
        type: 'Error',
        value: 'Unhandled Error',
        mechanism: {
          type: 'onerror',
          handled: false
        }
      };
    }
  }

  private static isInAppFrame(filename?: string): boolean {
    if (!filename) return false;
    
    // Consider frames as in-app if they're not from node_modules or external libraries
    return !filename.includes('node_modules') && 
           !filename.includes('chrome-extension://') &&
           !filename.includes('moz-extension://') &&
           !filename.includes('safari-extension://') &&
           !filename.includes('about:') &&
           !filename.includes('chrome://') &&
           !filename.includes('moz://');
  }
}
