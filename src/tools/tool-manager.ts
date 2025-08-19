import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import { SecurityManager } from "../utils/security";
import { Logger } from "../utils/logger";
import { ConfigManager } from "../config/config-manager";

const execAsync = promisify(exec);

export class ToolManager {
  private tools: DynamicStructuredTool[] = [];
  private securityManager: SecurityManager;
  private logger: Logger;
  private configManager: ConfigManager;

  constructor() {
    this.securityManager = SecurityManager.getInstance();
    this.logger = Logger.getInstance();
    this.configManager = ConfigManager.getInstance();
  }

  async initialize(): Promise<void> {
    this.logger.info("Initializing Tool Manager...", "ToolManager");

    // Create custom tools
    this.tools = [
      // Command execution tool
      new DynamicStructuredTool({
        name: "execute_command",
        description:
          "Execute a shell command and return the output. Use this for running terminal commands, checking system status, or performing file operations.",
        schema: z.object({
          command: z.string().describe("The shell command to execute"),
        }),
        func: async (input: { command: string }) => {
          try {
            // Validate command
            const validation = this.securityManager.validateCommand(input.command);
            if (!validation.isValid) {
              this.logger.warn(`Command validation failed: ${validation.error}`, "ToolManager");
              return `Error: ${validation.error}`;
            }

            const sanitizedCommand = this.securityManager.sanitizeCommand(input.command);
            this.logger.info(`Executing command: ${sanitizedCommand}`, "ToolManager");

            const { stdout, stderr } = await execAsync(sanitizedCommand);
            if (stderr) {
              this.logger.warn(`Command executed with warnings: ${stderr}`, "ToolManager");
              return `Command executed with warnings:\n${stdout}\nWarnings: ${stderr}`;
            }

            this.logger.success(`Command executed successfully: ${sanitizedCommand}`, "ToolManager");
            return `Command executed successfully:\n${stdout}`;
          } catch (error) {
            this.logger.error(`Error executing command: ${error}`, "ToolManager");
            return `Error executing command: ${error}`;
          }
        },
      }),

      // File read tool
      new DynamicStructuredTool({
        name: "read_file",
        description: "Read the contents of a file and return its content.",
        schema: z.object({
          filepath: z.string().describe("The path to the file to read"),
        }),
        func: async (input: { filepath: string }) => {
          try {
            // Validate file operation
            const validation = this.securityManager.validateFileOperation('read', input.filepath);
            if (!validation.isValid) {
              this.logger.warn(`File read validation failed: ${validation.error}`, "ToolManager");
              return `Error: ${validation.error}`;
            }

            const sanitizedPath = this.securityManager.sanitizePath(input.filepath);
            this.logger.info(`Reading file: ${sanitizedPath}`, "ToolManager");

            const stats = await fs.promises.stat(sanitizedPath);
            if (!this.securityManager.isFileSizeAllowed(stats.size)) {
              return `Error: File size (${stats.size} bytes) exceeds maximum allowed size`;
            }

            const content = await fs.promises.readFile(sanitizedPath, "utf-8");
            this.logger.success(`File read successfully: ${sanitizedPath}`, "ToolManager");
            return `File content:\n${content}`;
          } catch (error) {
            this.logger.error(`Error reading file: ${error}`, "ToolManager");
            return `Error reading file: ${error}`;
          }
        },
      }),

      // File write tool
      new DynamicStructuredTool({
        name: "write_file",
        description:
          "Write content to a file. If the file doesn't exist, it will be created.",
        schema: z.object({
          filepath: z.string().describe("The path to the file to write"),
          content: z.string().describe("The content to write to the file"),
        }),
        func: async (input: { filepath: string; content: string }) => {
          try {
            // Validate file operation
            const validation = this.securityManager.validateFileOperation('write', input.filepath, input.content);
            if (!validation.isValid) {
              this.logger.warn(`File write validation failed: ${validation.error}`, "ToolManager");
              return `Error: ${validation.error}`;
            }

            const sanitizedPath = this.securityManager.sanitizePath(input.filepath);
            this.logger.info(`Writing file: ${sanitizedPath}`, "ToolManager");

            await fs.promises.writeFile(sanitizedPath, input.content, "utf-8");
            this.logger.success(`File written successfully: ${sanitizedPath}`, "ToolManager");
            return `Content written to ${sanitizedPath} successfully.`;
          } catch (error) {
            this.logger.error(`Error writing file: ${error}`, "ToolManager");
            return `Error writing file: ${error}`;
          }
        },
      }),

      // Directory listing tool
      new DynamicStructuredTool({
        name: "list_directory",
        description: "List the contents of a directory.",
        schema: z.object({
          dirpath: z.string().describe("The path to the directory to list"),
        }),
        func: async (input: { dirpath: string }) => {
          try {
            // Validate directory access
            const validation = this.securityManager.validateFileOperation('read', input.dirpath);
            if (!validation.isValid) {
              this.logger.warn(`Directory access validation failed: ${validation.error}`, "ToolManager");
              return `Error: ${validation.error}`;
            }

            const sanitizedPath = this.securityManager.sanitizePath(input.dirpath);
            this.logger.info(`Listing directory: ${sanitizedPath}`, "ToolManager");

            const items = await fs.promises.readdir(sanitizedPath);
            const stats = await Promise.all(
              items.map(async (item) => {
                const itemPath = path.join(sanitizedPath, item);
                const stat = await fs.promises.stat(itemPath);
                return {
                  name: item,
                  type: stat.isDirectory() ? "directory" : "file",
                  size: stat.size,
                };
              })
            );

            const result = stats
              .map(
                (item) =>
                  `${item.type === "directory" ? "📁" : "📄"} ${item.name} (${
                    item.size
                  } bytes)`
              )
              .join("\n");

            this.logger.success(`Directory listed successfully: ${sanitizedPath}`, "ToolManager");
            return `Directory contents of ${sanitizedPath}:\n${result}`;
          } catch (error) {
            this.logger.error(`Error listing directory: ${error}`, "ToolManager");
            return `Error listing directory: ${error}`;
          }
        },
      }),

      // System info tool
      new DynamicStructuredTool({
        name: "system_info",
        description:
          "Get basic system information like OS, platform, and Node.js version.",
        schema: z.object({}),
        func: async () => {
          try {
            this.logger.info("Getting system information", "ToolManager");

            const { stdout: nodeVersion } = await execAsync("node --version");
            const { stdout: npmVersion } = await execAsync("npm --version");

            const systemInfo = `System Information:
- OS: ${process.platform}
- Architecture: ${process.arch}
- Node.js Version: ${nodeVersion.trim()}
- NPM Version: ${npmVersion.trim()}
- Current Directory: ${process.cwd()}
- Memory Usage: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB
- Uptime: ${Math.round(process.uptime())}s`;

            this.logger.success("System information retrieved successfully", "ToolManager");
            return systemInfo;
          } catch (error) {
            this.logger.error(`Error getting system info: ${error}`, "ToolManager");
            return `Error getting system info: ${error}`;
          }
        },
      }),

      // Calculator tool
      new DynamicStructuredTool({
        name: "calculator",
        description:
          "Perform mathematical calculations. Supports basic arithmetic operations.",
        schema: z.object({
          expression: z
            .string()
            .describe("The mathematical expression to evaluate"),
        }),
        func: async (input: { expression: string }) => {
          try {
            this.logger.info(`Calculating expression: ${input.expression}`, "ToolManager");

            // Safe evaluation of mathematical expressions
            const sanitized = input.expression.replace(/[^0-9+\-*/().\s]/g, "");

            // Additional safety check for dangerous expressions
            if (sanitized.includes('eval') || sanitized.includes('Function') || sanitized.includes('constructor')) {
              this.logger.warn("Dangerous expression detected in calculator", "ToolManager");
              return "Error: Expression contains potentially dangerous code";
            }

            const result = eval(sanitized);
            this.logger.success(`Calculation completed: ${input.expression} = ${result}`, "ToolManager");
            return `Calculation: ${input.expression} = ${result}`;
          } catch (error) {
            this.logger.error(`Error calculating expression: ${error}`, "ToolManager");
            return `Error calculating expression: ${error}`;
          }
        },
      }),
    ];
  }

  getTools(): DynamicStructuredTool[] {
    return this.tools;
  }

  getToolInfo(): Array<{ name: string; description: string; schema: any }> {
    return this.tools.map(tool => ({
      name: tool.name,
      description: tool.description,
      schema: tool.schema,
    }));
  }

  getToolCount(): number {
    return this.tools.length;
  }
}
