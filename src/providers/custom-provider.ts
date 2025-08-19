import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import {
  BaseMessage,
  HumanMessage,
  AIMessage,
  SystemMessage,
  FunctionMessage,
  ToolCall,
  BaseMessageChunk,
} from "@langchain/core/messages";
import { CallbackManagerForLLMRun } from "@langchain/core/callbacks/manager";
import { StructuredTool, StructuredToolInterface, DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { BaseLanguageModelCallOptions, BaseLanguageModelInput } from "@langchain/core/language_models/base";
import { RunnableInterface } from "@langchain/core/runnables";

export interface CustomProviderConfig {
  apiUrl: string;
  apiKey?: string;
  modelName?: string;
  temperature?: number;
  maxTokens?: number;
  headers?: Record<string, string>;
  timeout?: number;
}

export interface CustomToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface CustomProviderResponse {
  content: string;
  toolCalls?: ToolCall[];
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export class CustomProvider extends BaseChatModel {
  private config: CustomProviderConfig;
  private tools: StructuredTool[] = [];

  constructor(config: CustomProviderConfig) {
    super({});
    this.config = {
      modelName: "custom-model",
      temperature: 0.7,
      maxTokens: 1000,
      timeout: 30000,
      ...config,
    };
  }

  setTools(tools: StructuredTool[]): void {
    this.tools = tools;
  }

  /**
   * LangChain's standard tool binding interface.
   * This creates a new runnable with tools bound to it.
   *
   * @param tools - Array of tools to bind
   * @param _kwargs - Optional configuration (unused in this implementation)
   * @returns A new runnable instance with tools bound
   */
  bindTools(tools: (StructuredToolInterface | Record<string, unknown>)[], _kwargs?: Partial<BaseLanguageModelCallOptions> | undefined): RunnableInterface<BaseLanguageModelInput, BaseMessageChunk, BaseLanguageModelCallOptions> {
    // Convert tools to StructuredTool format if needed
    const structuredTools: StructuredTool[] = tools.map(tool => {
      if (tool instanceof StructuredTool) {
        return tool;
      } else if (typeof tool === 'object' && tool !== null) {
        // Convert Record<string, unknown> to StructuredTool
        return new DynamicStructuredTool({
          name: (tool as any).name || 'unknown_tool',
          description: (tool as any).description || 'A tool',
          schema: (tool as any).schema || z.object({}),
          func: (tool as any).func || (async () => 'Tool not implemented'),
        });
      }
      throw new Error(`Invalid tool format: ${typeof tool}`);
    });

    // Create a new instance with bound tools
    // This maintains immutability - the original instance is unchanged
    const boundProvider = new CustomProvider(this.config);
    boundProvider.tools = structuredTools;

    // Return a runnable that wraps the provider
    // This is LangChain's composition pattern
    return {
      invoke: async (input: BaseLanguageModelInput, config?: BaseLanguageModelCallOptions) => {
        const messages = Array.isArray(input) ? input : [input];
        return boundProvider.call(messages as BaseMessage[], config);
      },
      stream: async (input: BaseLanguageModelInput, config?: BaseLanguageModelCallOptions) => {
        // For streaming, we'll return a simple stream implementation
        const messages = Array.isArray(input) ? input : [input];
        const response = await boundProvider.call(messages as BaseMessage[], config);
        return [response] as any;
      },
      batch: async (inputs: BaseLanguageModelInput[], config?: BaseLanguageModelCallOptions) => {
        const results = await Promise.all(
          inputs.map(input => {
            const messages = Array.isArray(input) ? input : [input];
            return boundProvider.call(messages as BaseMessage[], config);
          })
        );
        return results;
      },
    } as RunnableInterface<BaseLanguageModelInput, BaseMessageChunk, BaseLanguageModelCallOptions>;
  }


  async _call(
    messages: BaseMessage[],
    options: this["ParsedCallOptions"],
    _runManager?: CallbackManagerForLLMRun
  ): Promise<BaseMessage> {
    const response = await this._generate(messages, options, _runManager);
    return response.generations[0].message;
  }

  async _generate(
    messages: BaseMessage[],
    options: this["ParsedCallOptions"],
    _runManager?: CallbackManagerForLLMRun
  ): Promise<{
    generations: { message: BaseMessage; text: string }[];
    llmOutput?: any;
  }> {
    const generations: { message: BaseMessage; text: string }[] = [];

    const response = await this._callAPI(messages, options);
    const aiMessage = new AIMessage({
      content: response.content,
      additional_kwargs: response.toolCalls
        ? { tool_calls: response.toolCalls }
        : {},
    });
    generations.push({ message: aiMessage, text: response.content });

    return {
      generations,
      llmOutput: {
        usage: response?.usage,
      },
    };
  }

  private async _callAPI(
    messages: BaseMessage[],
    _options: this["ParsedCallOptions"]
  ): Promise<CustomProviderResponse> {
    const payload = this._buildPayload(messages, _options);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...this.config.headers,
    };

    if (this.config.apiKey) {
      headers["Authorization"] = `Bearer ${this.config.apiKey}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(this.config.apiUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(
          `API call failed: ${response.status} ${response.statusText}`
        );
      }

      const data = await response.json();
      return this._parseResponse(data);
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Builds the API payload for the LLM provider.
   * This is where tools get converted from LangChain format to provider-specific format.
   *
   * @param messages - Array of chat messages
   * @param _options - Call options (unused in this implementation)
   * @returns Formatted payload for the API call
   */
  private _buildPayload(
    messages: BaseMessage[],
    _options: this["ParsedCallOptions"]
  ): any {
    // Convert LangChain messages to provider format
    const formattedMessages = messages.map((msg) => {
      if (msg instanceof HumanMessage) {
        return { role: "user", content: msg.content };
      } else if (msg instanceof AIMessage) {
        return { role: "assistant", content: msg.content };
      } else if (msg instanceof SystemMessage) {
        return { role: "system", content: msg.content };
      } else if (msg instanceof FunctionMessage) {
        return { role: "function", content: msg.content, name: msg.name };
      }
      return { role: "user", content: msg.content };
    });

    const payload: any = {
      messages: formattedMessages,
      model: this.config.modelName,
      temperature: this.config.temperature,
      max_tokens: this.config.maxTokens,
    };

    // THIS IS THE KEY PART: Convert LangChain tools to provider-specific format
    // Each provider (OpenAI, Anthropic, etc.) expects tools in a different format
    if (this.tools.length > 0) {
      payload.tools = this.tools.map((tool) => ({
        type: "function", // OpenAI-style format
        function: {
          name: tool.name,
          description: tool.description,
          parameters: this._convertToolSchema(tool.schema),
        },
      }));
      payload.tool_choice = "auto"; // Let the model decide when to use tools
    }

    // 🚨 WARNING: If you comment out the above code, the LLM won't know about tools!
    // The LLM only sees what's in the API payload, not what's stored in bindTools()

    return payload;
  }

  private _convertToolSchema(schema: any): any {
    if (schema instanceof z.ZodObject) {
      return schema.shape;
    }
    return schema;
  }

  private _parseResponse(data: any): CustomProviderResponse {
    const content = data.choices?.[0]?.message?.content || "";
    const toolCalls = data.choices?.[0]?.message?.tool_calls;
    const usage = data.usage;

    return {
      content,
      toolCalls,
      usage,
    };
  }

  _llmType(): string {
    return "custom_provider";
  }

  _modelType(): string {
    return "custom_chat_model";
  }
}

// Factory function to create custom provider instances
export function createCustomProvider(
  config: CustomProviderConfig
): CustomProvider {
  return new CustomProvider(config);
}

// Provider management
export class CustomProviderManager {
  private providers: Map<string, CustomProvider> = new Map();

  registerProvider(name: string, config: CustomProviderConfig): CustomProvider {
    const provider = createCustomProvider(config);
    this.providers.set(name, provider);
    return provider;
  }

  getProvider(name: string): CustomProvider | undefined {
    return this.providers.get(name);
  }

  listProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}
