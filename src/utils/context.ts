import { RuntimeContext, OSContext, BrowserContext, TelegramContext } from '../types';

export class ContextCollector {
  static getRuntimeContext(): RuntimeContext {
    return {
      name: 'javascript',
      version: this.getJavaScriptVersion()
    };
  }

  static getOSContext(): OSContext {
    const userAgent = navigator.userAgent;
    
    if (userAgent.includes('Windows')) {
      return {
        name: 'Windows',
        version: this.extractWindowsVersion(userAgent)
      };
    } else if (userAgent.includes('Mac OS X')) {
      return {
        name: 'macOS',
        version: this.extractMacOSVersion(userAgent)
      };
    } else if (userAgent.includes('Linux')) {
      return {
        name: 'Linux',
        version: 'Unknown'
      };
    } else if (userAgent.includes('Android')) {
      return {
        name: 'Android',
        version: this.extractAndroidVersion(userAgent)
      };
    } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
      return {
        name: 'iOS',
        version: this.extractIOSVersion(userAgent)
      };
    }

    return {
      name: 'Unknown',
      version: 'Unknown'
    };
  }

  static getBrowserContext(): BrowserContext {
    const userAgent = navigator.userAgent;
    
    if (userAgent.includes('Chrome') && !userAgent.includes('Edge')) {
      return {
        name: 'Chrome',
        version: this.extractChromeVersion(userAgent),
        user_agent: userAgent
      };
    } else if (userAgent.includes('Firefox')) {
      return {
        name: 'Firefox',
        version: this.extractFirefoxVersion(userAgent),
        user_agent: userAgent
      };
    } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
      return {
        name: 'Safari',
        version: this.extractSafariVersion(userAgent),
        user_agent: userAgent
      };
    } else if (userAgent.includes('Edge')) {
      return {
        name: 'Edge',
        version: this.extractEdgeVersion(userAgent),
        user_agent: userAgent
      };
    }

    return {
      name: 'Unknown',
      version: 'Unknown',
      user_agent: userAgent
    };
  }

  static getTelegramContext(): TelegramContext | null {
    // Check if we're in a Telegram Mini App environment
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      const webApp = window.Telegram.WebApp;
      return {
        version: webApp.version || 'Unknown',
        platform: webApp.platform || 'Unknown',
        init_data: webApp.initData || undefined,
        user_id: webApp.initDataUnsafe?.user?.id?.toString() || undefined,
        username: webApp.initDataUnsafe?.user?.username || undefined
      };
    }

    return null;
  }

  private static getJavaScriptVersion(): string {
    // Get JavaScript engine version
    const userAgent = navigator.userAgent;
    
    if (userAgent.includes('Chrome')) {
      const match = userAgent.match(/Chrome\/(\d+)/);
      return match ? `V8 ${match[1]}` : 'V8 Unknown';
    } else if (userAgent.includes('Firefox')) {
      const match = userAgent.match(/Firefox\/(\d+)/);
      return match ? `SpiderMonkey ${match[1]}` : 'SpiderMonkey Unknown';
    } else if (userAgent.includes('Safari')) {
      const match = userAgent.match(/Version\/(\d+)/);
      return match ? `JavaScriptCore ${match[1]}` : 'JavaScriptCore Unknown';
    }

    return 'Unknown';
  }

  private static extractWindowsVersion(userAgent: string): string {
    const match = userAgent.match(/Windows NT (\d+\.\d+)/);
    if (match) {
      const version = match[1];
      const versions: Record<string, string> = {
        '10.0': '10',
        '6.3': '8.1',
        '6.2': '8',
        '6.1': '7',
        '6.0': 'Vista',
        '5.2': 'XP'
      };
      return versions[version] || version;
    }
    return 'Unknown';
  }

  private static extractMacOSVersion(userAgent: string): string {
    const match = userAgent.match(/Mac OS X (\d+[._]\d+)/);
    return match ? match[1].replace('_', '.') : 'Unknown';
  }

  private static extractAndroidVersion(userAgent: string): string {
    const match = userAgent.match(/Android (\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  private static extractIOSVersion(userAgent: string): string {
    const match = userAgent.match(/OS (\d+[._]\d+)/);
    return match ? match[1].replace('_', '.') : 'Unknown';
  }

  private static extractChromeVersion(userAgent: string): string {
    const match = userAgent.match(/Chrome\/(\d+\.\d+\.\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  private static extractFirefoxVersion(userAgent: string): string {
    const match = userAgent.match(/Firefox\/(\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  private static extractSafariVersion(userAgent: string): string {
    const match = userAgent.match(/Version\/(\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }

  private static extractEdgeVersion(userAgent: string): string {
    const match = userAgent.match(/Edge\/(\d+\.\d+)/);
    return match ? match[1] : 'Unknown';
  }
}
