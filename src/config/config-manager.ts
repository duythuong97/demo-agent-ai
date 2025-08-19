import * as dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables
dotenv.config();

// Configuration schema for validation
const ConfigSchema = z.object({
  // OpenAI Configuration
  openai: z.object({
    apiKey: z.string().min(1, 'OpenAI API key is required'),
    modelName: z.string().default('gpt-3.5-turbo'),
    temperature: z.number().min(0).max(2).default(0.7),
    maxTokens: z.number().positive().default(1000),
  }),

  // Application Configuration
  app: z.object({
    logLevel: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    maxMemorySize: z.number().positive().default(1000),
    enableVerboseLogging: z.boolean().default(false),
    demoMode: z.boolean().default(true),
  }),

  // Security Configuration
  security: z.object({
    allowedCommands: z.array(z.string()).default(['ls', 'pwd', 'date', 'whoami', 'echo']),
    restrictedPaths: z.array(z.string()).default(['/etc', '/var', '/usr']),
    maxFileSize: z.number().positive().default(1048576), // 1MB
  }),

  // Performance Configuration
  performance: z.object({
    cacheEnabled: z.boolean().default(true),
    cacheTTL: z.number().positive().default(3600),
    maxConcurrentRequests: z.number().positive().default(5),
  }),

  // Vector Store Configuration (optional)
  vectorStore: z.object({
    pinecone: z.object({
      apiKey: z.string().optional(),
      environment: z.string().optional(),
      indexName: z.string().optional(),
    }).optional(),
  }).optional(),
});

export type Config = z.infer<typeof ConfigSchema>;

export class ConfigManager {
  private static instance: ConfigManager;
  private config: Config;

  private constructor() {
    this.config = this.loadConfig();
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  private loadConfig(): Config {
    try {
      const rawConfig = {
        openai: {
          apiKey: process.env.OPENAI_API_KEY,
          modelName: process.env.OPENAI_MODEL_NAME,
          temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.7'),
          maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '1000'),
        },
        app: {
          logLevel: process.env.LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error',
          maxMemorySize: parseInt(process.env.MAX_MEMORY_SIZE || '1000'),
          enableVerboseLogging: process.env.ENABLE_VERBOSE_LOGGING === 'true',
          demoMode: process.env.DEMO_MODE !== 'false',
        },
        security: {
          allowedCommands: process.env.ALLOWED_COMMANDS?.split(',') || ['ls', 'pwd', 'date', 'whoami', 'echo'],
          restrictedPaths: process.env.RESTRICTED_PATHS?.split(',') || ['/etc', '/var', '/usr'],
          maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '1048576'),
        },
        performance: {
          cacheEnabled: process.env.CACHE_ENABLED !== 'false',
          cacheTTL: parseInt(process.env.CACHE_TTL || '3600'),
          maxConcurrentRequests: parseInt(process.env.MAX_CONCURRENT_REQUESTS || '5'),
        },
        vectorStore: {
          pinecone: {
            apiKey: process.env.PINECONE_API_KEY,
            environment: process.env.PINECONE_ENVIRONMENT,
            indexName: process.env.PINECONE_INDEX_NAME,
          },
        },
      };

      return ConfigSchema.parse(rawConfig);
    } catch (error) {
      console.error('❌ Configuration validation failed:', error);
      throw new Error('Invalid configuration. Please check your environment variables.');
    }
  }

  public getConfig(): Config {
    return this.config;
  }

  public getOpenAIConfig() {
    return this.config.openai;
  }

  public getAppConfig() {
    return this.config.app;
  }

  public getSecurityConfig() {
    return this.config.security;
  }

  public getPerformanceConfig() {
    return this.config.performance;
  }

  public getVectorStoreConfig() {
    return this.config.vectorStore;
  }

  public isDemoMode(): boolean {
    return this.config.app.demoMode;
  }

  public isVerboseLoggingEnabled(): boolean {
    return this.config.app.enableVerboseLogging;
  }

  public isCacheEnabled(): boolean {
    return this.config.performance.cacheEnabled;
  }
}
