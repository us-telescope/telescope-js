import { ErrorEvent, Transport } from '../types';

export class ConsoleTransport implements Transport {
  async send(event: ErrorEvent): Promise<void> {
    console.group(`🔭 Telescope Error Event: ${event.event_id}`);
    console.log('Level:', event.level);
    console.log('Timestamp:', new Date(event.timestamp).toISOString());
    
    if (event.exception?.values) {
      console.group('Exceptions:');
      event.exception.values.forEach((exception, index) => {
        console.log(`Exception ${index + 1}:`, {
          type: exception.type,
          value: exception.value,
          stacktrace: exception.stacktrace
        });
      });
      console.groupEnd();
    }

    if (event.breadcrumbs && event.breadcrumbs.length > 0) {
      console.group('Breadcrumbs:');
      event.breadcrumbs.forEach((breadcrumb, index) => {
        console.log(`Breadcrumb ${index + 1}:`, breadcrumb);
      });
      console.groupEnd();
    }

    if (event.context) {
      console.group('Context:');
      console.log('Runtime:', event.context.runtime);
      console.log('OS:', event.context.os);
      console.log('Browser:', event.context.browser);
      if (event.context.telegram) {
        console.log('Telegram:', event.context.telegram);
      }
      console.groupEnd();
    }

    if (event.tags && Object.keys(event.tags).length > 0) {
      console.log('Tags:', event.tags);
    }

    if (event.extra && Object.keys(event.extra).length > 0) {
      console.log('Extra:', event.extra);
    }

    console.groupEnd();
  }
}
