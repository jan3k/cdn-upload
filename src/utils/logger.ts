type LogContext = Record<string, unknown>;

class Logger {
  private format(message: string, channel: string, context: LogContext): string {
    const timestamp = new Date().toISOString();
    const contextStr = Object.keys(context).length > 0 ? ' ' + JSON.stringify(context) : '';
    return `[${timestamp}] [${channel}] ${message}${contextStr}`;
  }

  log(message: string, channel = 'APP', context: LogContext = {}): void {
    console.log(this.format(message, channel, context));
  }

  error(message: string, channel = 'APP', context: LogContext = {}): void {
    console.error(this.format(message, channel, context));
  }

  warn(message: string, channel = 'APP', context: LogContext = {}): void {
    console.warn(this.format(message, channel, context));
  }
}

export const logger = new Logger();
