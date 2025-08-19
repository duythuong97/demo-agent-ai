import { BufferMemory } from "langchain/memory";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { Document } from "@langchain/core/documents";
import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";

export interface MemoryEntry {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export class MemoryManager {
  private conversationMemory!: BufferMemory;
  private vectorMemory!: MemoryVectorStore;
  private memoryEntries: MemoryEntry[] = [];
  private llm!: ChatOpenAI;

  async initialize(): Promise<void> {
    console.log("🧠 Initializing Memory Manager...");

    // Initialize LLM for memory operations
    this.llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "gpt-3.5-turbo",
      temperature: 0.1,
    });

    // Initialize conversation memory
    this.conversationMemory = new BufferMemory({
      returnMessages: true,
      memoryKey: "chat_history",
      inputKey: "input",
    });

    // Initialize vector memory
    this.vectorMemory = new MemoryVectorStore(
      new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
      })
    );

    console.log("✅ Memory Manager initialized successfully");
  }

  async addToMemory(
    role: "user" | "assistant",
    content: string
  ): Promise<void> {
    const entry: MemoryEntry = {
      role,
      content,
      timestamp: new Date(),
    };

    this.memoryEntries.push(entry);

    // Add to conversation memory
    if (role === "user") {
      await this.conversationMemory.saveContext(
        { input: content },
        { output: "" }
      );
    }

    // Add to vector memory for semantic search
    if (content.length > 10) {
      // Only add substantial content
      const doc = new Document({
        pageContent: content,
        metadata: {
          role,
          timestamp: entry.timestamp.toISOString(),
          type: "conversation",
        },
      });
      await this.vectorMemory.addDocuments([doc]);
    }
  }

  async getMemory(): Promise<any> {
    return await this.conversationMemory.loadMemoryVariables({});
  }

  async getMemoryEntries(): Promise<MemoryEntry[]> {
    return this.memoryEntries;
  }

  async searchMemory(query: string, limit: number = 5): Promise<Document[]> {
    try {
      const results = await this.vectorMemory.similaritySearch(query, limit);
      return results;
    } catch (error) {
      console.error("Error searching vector memory:", error);
      return [];
    }
  }

  async getMemoryStats(): Promise<{
    totalEntries: number;
    userMessages: number;
    assistantMessages: number;
    vectorDocuments: number;
    oldestEntry: Date | null;
    newestEntry: Date | null;
  }> {
    const userMessages = this.memoryEntries.filter(
      (e) => e.role === "user"
    ).length;
    const assistantMessages = this.memoryEntries.filter(
      (e) => e.role === "assistant"
    ).length;

    const timestamps = this.memoryEntries.map((e) => e.timestamp);
    const oldestEntry =
      timestamps.length > 0
        ? new Date(Math.min(...timestamps.map((t) => t.getTime())))
        : null;
    const newestEntry =
      timestamps.length > 0
        ? new Date(Math.max(...timestamps.map((t) => t.getTime())))
        : null;

    return {
      totalEntries: this.memoryEntries.length,
      userMessages,
      assistantMessages,
      vectorDocuments: 0, // MemoryVectorStore doesn't expose index size
      oldestEntry,
      newestEntry,
    };
  }

  async clearMemory(): Promise<void> {
    this.memoryEntries = [];
    await this.conversationMemory.clear();
    // Note: MemoryVectorStore doesn't have a clear method, so we'll create a new one
    this.vectorMemory = new MemoryVectorStore(
      new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
      })
    );
    console.log("🧹 Memory cleared successfully");
  }

  async createMemoryChain(): Promise<any> {
    // Modern approach using RunnableSequence instead of deprecated ConversationChain
    const conversationPrompt = PromptTemplate.fromTemplate(
      "The following is a friendly conversation between a Human and an AI. The AI is helpful, creative, clever, and very friendly.\n\nCurrent conversation:\n{history}\nHuman: {input}\nAI:"
    );

    return RunnableSequence.from([
      conversationPrompt,
      this.llm,
      new StringOutputParser(),
    ]);
  }

  async summarizeMemory(): Promise<string> {
    if (this.memoryEntries.length === 0) {
      return "No memory entries to summarize.";
    }

    try {
      const summaryPrompt = `Summarize the following conversation in 2-3 sentences:
${this.memoryEntries.map((e) => `${e.role}: ${e.content}`).join("\n")}

Summary:`;

      const response = await this.llm.invoke(summaryPrompt);
      return response.content as string;
    } catch (error) {
      return `Error generating summary: ${error}`;
    }
  }
}
