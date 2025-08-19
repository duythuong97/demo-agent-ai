import { ChatOpenAI } from "@langchain/openai";
import { AgentExecutor, createOpenAIFunctionsAgent } from "langchain/agents";
import { ToolManager } from "../tools/tool-manager";
import { MemoryManager } from "../memory/memory-manager";
import { VectorStoreManager } from "../vector-store/vector-store-manager";
import { ChainManager } from "../chains/chain-manager";
import { PromptManager } from "../prompts/prompt-manager";
import { OutputParser } from "../parsers/output-parser";
import { ConfigManager } from "../config/config-manager";
import { Logger } from "../utils/logger";

export interface AIAgentConfig {
  toolManager: ToolManager;
  memoryManager: MemoryManager;
  vectorStoreManager: VectorStoreManager;
  chainManager: ChainManager;
  promptManager: PromptManager;
  outputParser: OutputParser;
  memoryType?: "conversation" | "vector" | "both";
  enabledTools?: string[];
}

export class AIAgent {
  private readonly config: AIAgentConfig;
  private llm!: ChatOpenAI;
  private agent!: AgentExecutor;
  private configManager: ConfigManager;
  private logger: Logger;

  constructor(config: AIAgentConfig) {
    this.config = config;
    this.configManager = ConfigManager.getInstance();
    this.logger = Logger.getInstance();
  }

  async initialize(): Promise<void> {
    this.logger.info("Initializing AI Agent...", "AIAgent");

    // Get configuration
    const openAIConfig = this.configManager.getOpenAIConfig();

    // Initialize LLM
    this.llm = new ChatOpenAI({
      openAIApiKey: openAIConfig.apiKey,
      modelName: openAIConfig.modelName,
      temperature: openAIConfig.temperature,
      maxTokens: openAIConfig.maxTokens,
    });

    // Initialize all managers
    this.logger.info("Initializing managers...", "AIAgent");
    await this.config.toolManager.initialize();
    await this.config.memoryManager.initialize();
    await this.config.vectorStoreManager.initialize();
    await this.config.chainManager.initialize();
    await this.config.promptManager.initialize();
    await this.config.outputParser.initialize();

    // Create agent with tools
    const tools = this.config.toolManager.getTools();
    const prompt = this.config.promptManager.getAgentPrompt();

    const agentRunnable = await createOpenAIFunctionsAgent({
      llm: this.llm,
      tools,
      prompt,
    });

    this.agent = new AgentExecutor({
      agent: agentRunnable,
      tools,
      verbose: this.configManager.isVerboseLoggingEnabled(),
    });

    this.logger.success("AI Agent initialized successfully", "AIAgent");
  }

  async processInput(input: string): Promise<string> {
    this.logger.info(`Processing input: ${input.substring(0, 50)}...`, "AIAgent");

    try {
      // Add to memory
      await this.config.memoryManager.addToMemory("user", input);

      // Process with agent
      const result = await this.agent.invoke({
        input,
        chat_history: await this.config.memoryManager.getMemory(),
      });

      // Add response to memory
      await this.config.memoryManager.addToMemory("assistant", result.output);

      this.logger.success("Input processed successfully", "AIAgent");
      return result.output as string;
    } catch (error) {
      this.logger.error("Failed to process input", "AIAgent", error as Error);
      throw error;
    }
  }

  getMemoryManager(): MemoryManager {
    return this.config.memoryManager;
  }

  getToolManager(): ToolManager {
    return this.config.toolManager;
  }

  getChainManager(): ChainManager {
    return this.config.chainManager;
  }
}
