import * as path from 'path';
import { ConfigManager } from '../config/config-manager';
import { Logger } from './logger';

export class SecurityManager {
  private static instance: SecurityManager;
  private configManager: ConfigManager;
  private logger: Logger;

  private constructor() {
    this.configManager = ConfigManager.getInstance();
    this.logger = Logger.getInstance();
  }

  public static getInstance(): SecurityManager {
    if (!SecurityManager.instance) {
      SecurityManager.instance = new SecurityManager();
    }
    return SecurityManager.instance;
  }

  /**
   * Validates if a command is allowed to be executed
   */
  public isCommandAllowed(command: string): boolean {
    const allowedCommands = this.configManager.getSecurityConfig().allowedCommands;
    const commandName = command.split(' ')[0].toLowerCase();

    const isAllowed = allowedCommands.some(allowed =>
      commandName === allowed.toLowerCase()
    );

    if (!isAllowed) {
      this.logger.warn(`Command not allowed: ${commandName}`, 'SecurityManager');
    }

    return isAllowed;
  }

  /**
   * Validates if a file path is safe to access
   */
  public isPathSafe(filePath: string): boolean {
    const restrictedPaths = this.configManager.getSecurityConfig().restrictedPaths;
    const resolvedPath = path.resolve(filePath);

    const isRestricted = restrictedPaths.some(restricted =>
      resolvedPath.startsWith(path.resolve(restricted))
    );

    if (isRestricted) {
      this.logger.warn(`Access to restricted path attempted: ${resolvedPath}`, 'SecurityManager');
    }

    return !isRestricted;
  }

  /**
   * Validates file size before operations
   */
  public isFileSizeAllowed(fileSize: number): boolean {
    const maxFileSize = this.configManager.getSecurityConfig().maxFileSize;
    const isAllowed = fileSize <= maxFileSize;

    if (!isAllowed) {
      this.logger.warn(`File size exceeds limit: ${fileSize} bytes (max: ${maxFileSize})`, 'SecurityManager');
    }

    return isAllowed;
  }

  /**
   * Sanitizes a file path to prevent directory traversal attacks
   */
  public sanitizePath(filePath: string): string {
    // Remove any null bytes
    let sanitized = filePath.replace(/\0/g, '');

    // Normalize the path
    sanitized = path.normalize(sanitized);

    // Remove any attempts at directory traversal
    sanitized = sanitized.replace(/\.\./g, '');

    // Ensure the path is within the current working directory
    const resolvedPath = path.resolve(sanitized);
    const cwd = process.cwd();

    if (!resolvedPath.startsWith(cwd)) {
      this.logger.warn(`Path traversal attempt detected: ${filePath}`, 'SecurityManager');
      return path.join(cwd, path.basename(sanitized));
    }

    return resolvedPath;
  }

  /**
   * Validates and sanitizes command input
   */
  public sanitizeCommand(command: string): string {
    // Remove any null bytes
    let sanitized = command.replace(/\0/g, '');

    // Remove any attempts at command injection
    sanitized = sanitized.replace(/[;&|`$(){}[\]]/g, '');

    // Trim whitespace
    sanitized = sanitized.trim();

    return sanitized;
  }

  /**
   * Validates if content is safe to write to a file
   */
  public isContentSafe(content: string): boolean {
    // Check for potentially dangerous patterns
    const dangerousPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /data:text\/html/gi,
      /vbscript:/gi,
      /on\w+\s*=/gi,
    ];

    const hasDangerousContent = dangerousPatterns.some(pattern =>
      pattern.test(content)
    );

    if (hasDangerousContent) {
      this.logger.warn('Potentially dangerous content detected in file write operation', 'SecurityManager');
    }

    return !hasDangerousContent;
  }

  /**
   * Comprehensive validation for file operations
   */
  public validateFileOperation(
    operation: 'read' | 'write',
    filePath: string,
    content?: string,
    fileSize?: number
  ): { isValid: boolean; error?: string } {
    // Check if path is safe
    if (!this.isPathSafe(filePath)) {
      return {
        isValid: false,
        error: 'Access to restricted path is not allowed'
      };
    }

    // Sanitize the path (not used in this context but kept for future use)
    // const sanitizedPath = this.sanitizePath(filePath);

    // For write operations, check content safety
    if (operation === 'write' && content) {
      if (!this.isContentSafe(content)) {
        return {
          isValid: false,
          error: 'Content contains potentially dangerous patterns'
        };
      }
    }

    // Check file size if provided
    if (fileSize && !this.isFileSizeAllowed(fileSize)) {
      return {
        isValid: false,
        error: 'File size exceeds maximum allowed size'
      };
    }

    return { isValid: true };
  }

  /**
   * Comprehensive validation for command execution
   */
  public validateCommand(command: string): { isValid: boolean; error?: string } {
    // Check if command is allowed
    if (!this.isCommandAllowed(command)) {
      return {
        isValid: false,
        error: 'Command is not in the allowed list'
      };
    }

    // Sanitize the command
    const sanitizedCommand = this.sanitizeCommand(command);

    if (sanitizedCommand !== command) {
      this.logger.warn(`Command was sanitized: ${command} -> ${sanitizedCommand}`, 'SecurityManager');
    }

    return { isValid: true };
  }
}
