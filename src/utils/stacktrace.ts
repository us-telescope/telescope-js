import StackTrace from 'stacktrace-js';
import { StackFrame, Exception } from '../types';

export class StackTraceParser {
  static async parseError(error: Error): Promise<Exception> {
    try {
      const stackFrames = await StackTrace.fromError(error);
      const parsedFrames: StackFrame[] = stackFrames.map(frame => ({
        filename: frame.fileName,
        function: frame.functionName,
        lineno: frame.lineNumber,
        colno: frame.columnNumber,
        in_app: this.isInAppFrame(frame.fileName),
        abs_path: frame.fileName
      }));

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
