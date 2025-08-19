import { AgentExecutor, createOpenAIFunctionsAgent } from "langchain/agents";
import { ToolManager } from "../tools/tool-manager";
import { MemoryManager } from "../memory/memory-manager";
import { VectorStoreManager } from "../vector-store/vector-store-manager";
import { ChainManager } from "../chains/chain-manager";
import { PromptManager } from "../prompts/prompt-manager";
import { OutputParser } from "../parsers/output-parser";
import {
  CustomProvider,
  CustomProviderConfig,
  CustomProviderManager,
} from "../providers/custom-provider";
// import { StructuredTool } from "@langchain/core/tools";
import * as readline from "readline";

export interface CustomAgentConfig {
  toolManager: ToolManager;
  memoryManager: MemoryManager;
  vectorStoreManager: VectorStoreManager;
  chainManager: ChainManager;
  promptManager: PromptManager;
  outputParser: OutputParser;
  providerConfig: CustomProviderConfig;
  memoryType?: "conversation" | "vector" | "both";
  enabledTools?: string[];
}

export class CustomAgent {
  private readonly config: CustomAgentConfig;
  private llm!: CustomProvider;
  private agent!: AgentExecutor;
  private readonly rl: readline.Interface;
  private providerManager: CustomProviderManager;

  constructor(config: CustomAgentConfig) {
    this.config = config;
    this.providerManager = new CustomProviderManager();
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }

  async initialize(): Promise<void> {
    // Initialize custom provider
    this.llm = this.providerManager.registerProvider(
      "main",
      this.config.providerConfig
    );

    // Initialize all managers
    await this.config.toolManager.initialize();
    await this.config.memoryManager.initialize();
    await this.config.vectorStoreManager.initialize();
    await this.config.chainManager.initialize();
    await this.config.promptManager.initialize();
    await this.config.outputParser.initialize();

    // Get tools and bind them to the provider
    const tools = this.config.toolManager.getTools();
    this.llm.bindTools(tools);

    // Create agent with tools
    const prompt = this.config.promptManager.getAgentPrompt();

    const agentRunnable = await createOpenAIFunctionsAgent({
      llm: this.llm,
      tools,
      prompt,
    });

    this.agent = new AgentExecutor({
      agent: agentRunnable,
      tools,
      verbose: false,
    });
  }

  async startInteractiveSession(): Promise<void> {
    const askQuestion = (): Promise<void> => {
      return new Promise((resolve) => {
        this.rl.question("🤖 You: ", async (input) => {
          if (input.toLowerCase() === "exit") {
            this.rl.close();
            resolve();
            return;
          }

          if (input.toLowerCase() === "help") {
            this.showHelp();
            resolve(askQuestion());
            return;
          }

          await this.processUserInput(input);

          resolve(askQuestion());
        });
      });
    };

    await askQuestion();
  }

  private async processUserInput(input: string): Promise<string> {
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

      return result.output as string;
    } catch (error) {
      console.error("❌ Error processing input:", error);
      return "I encountered an error while processing your request. Please try again.";
    }
  }

  private showHelp(): void {
    console.log("\n📚 Available Commands:");
    console.log("  help     - Show this help message");
    console.log("  exit     - Exit the chat session");
    console.log("");
  }

  getProvider(): CustomProvider {
    return this.llm;
  }

  getProviderManager(): CustomProviderManager {
    return this.providerManager;
  }
}
