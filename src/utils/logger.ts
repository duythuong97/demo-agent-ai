import chalk from 'chalk';
import { ConfigManager } from '../config/config-manager';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export class Logger {
  private static instance: Logger;
  private configManager: ConfigManager;
  private logLevel: LogLevel;

  private constructor() {
    this.configManager = ConfigManager.getInstance();
    this.logLevel = this.getLogLevelFromString(this.configManager.getAppConfig().logLevel);
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private getLogLevelFromString(level: string): LogLevel {
    switch (level.toLowerCase()) {
      case 'debug':
        return LogLevel.DEBUG;
      case 'info':
        return LogLevel.INFO;
      case 'warn':
        return LogLevel.WARN;
      case 'error':
        return LogLevel.ERROR;
      default:
        return LogLevel.INFO;
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.logLevel;
  }

  private formatMessage(level: string, message: string, context?: string): string {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` [${context}]` : '';
    return `${timestamp} ${level}${contextStr}: ${message}`;
  }

  public debug(message: string, context?: string): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      const formattedMessage = this.formatMessage('DEBUG', message, context);
      console.log(chalk.gray(formattedMessage));
    }
  }

  public info(message: string, context?: string): void {
    if (this.shouldLog(LogLevel.INFO)) {
      const formattedMessage = this.formatMessage('INFO', message, context);
      console.log(chalk.blue(formattedMessage));
    }
  }

  public warn(message: string, context?: string): void {
    if (this.shouldLog(LogLevel.WARN)) {
      const formattedMessage = this.formatMessage('WARN', message, context);
      console.log(chalk.yellow(formattedMessage));
    }
  }

  public error(message: string, context?: string, error?: Error): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      const formattedMessage = this.formatMessage('ERROR', message, context);
      console.error(chalk.red(formattedMessage));

      if (error && this.configManager.isVerboseLoggingEnabled()) {
        console.error(chalk.red('Stack trace:'), error.stack);
      }
    }
  }

  public success(message: string, context?: string): void {
    if (this.shouldLog(LogLevel.INFO)) {
      const formattedMessage = this.formatMessage('SUCCESS', message, context);
      console.log(chalk.green(formattedMessage));
    }
  }

  public demo(message: string): void {
    if (this.configManager.isDemoMode()) {
      console.log(chalk.cyan(`🎯 DEMO: ${message}`));
    }
  }

  public table(data: any[]): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.table(data);
    }
  }

  public progress(message: string): void {
    if (this.shouldLog(LogLevel.INFO)) {
      process.stdout.write(chalk.blue(`⏳ ${message}...`));
    }
  }

  public clearProgress(): void {
    if (this.shouldLog(LogLevel.INFO)) {
      process.stdout.clearLine(0);
      process.stdout.cursorTo(0);
    }
  }
}
