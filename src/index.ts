// Core LangChain functionality exports
export { AIAgent, AIAgentConfig } from './agent/ai-agent';
export { CustomAgent, CustomAgentConfig } from './agent/custom-agent';
export { MemoryManager, MemoryEntry } from './memory/memory-manager';
export { ToolManager } from './tools/tool-manager';
export { ChainManager } from './chains/chain-manager';
export { PromptManager } from './prompts/prompt-manager';
export { OutputParser } from './parsers/output-parser';
export { VectorStoreManager, DocumentData } from './vector-store/vector-store-manager';
export { CustomProvider, CustomProviderConfig, CustomProviderManager } from './providers/custom-provider';

// Configuration and utilities
export { ConfigManager, Config } from './config/config-manager';
export { Logger, LogLevel } from './utils/logger';
export { SecurityManager } from './utils/security';

// Main application class
import { AIAgent, AIAgentConfig } from './agent/ai-agent';
import { MemoryManager } from './memory/memory-manager';
import { ToolManager } from './tools/tool-manager';
import { ChainManager } from './chains/chain-manager';
import { PromptManager } from './prompts/prompt-manager';
import { OutputParser } from './parsers/output-parser';
import { VectorStoreManager } from './vector-store/vector-store-manager';

export class LangChainCore {
  private agent: AIAgent;
  private memoryManager: MemoryManager;
  private toolManager: ToolManager;
  private chainManager: ChainManager;
  private promptManager: PromptManager;
  private outputParser: OutputParser;
  private vectorStoreManager: VectorStoreManager;

  constructor() {
    this.memoryManager = new MemoryManager();
    this.toolManager = new ToolManager();
    this.chainManager = new ChainManager();
    this.promptManager = new PromptManager();
    this.outputParser = new OutputParser();
    this.vectorStoreManager = new VectorStoreManager();

    const config: AIAgentConfig = {
      toolManager: this.toolManager,
      memoryManager: this.memoryManager,
      vectorStoreManager: this.vectorStoreManager,
      chainManager: this.chainManager,
      promptManager: this.promptManager,
      outputParser: this.outputParser,
    };

    this.agent = new AIAgent(config);
  }

  async initialize(): Promise<void> {
    await this.agent.initialize();
  }

  async processInput(input: string): Promise<string> {
    return await this.agent.processInput(input);
  }

  getMemoryManager(): MemoryManager {
    return this.memoryManager;
  }

  getToolManager(): ToolManager {
    return this.toolManager;
  }

  getChainManager(): ChainManager {
    return this.chainManager;
  }

  getPromptManager(): PromptManager {
    return this.promptManager;
  }

  getOutputParser(): OutputParser {
    return this.outputParser;
  }

  getVectorStoreManager(): VectorStoreManager {
    return this.vectorStoreManager;
  }
}

// Default export
export default LangChainCore;
