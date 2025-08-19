import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
// import { Document } from "@langchain/core/documents";

export class ChainManager {
  private llm!: ChatOpenAI;
  private vectorStore!: MemoryVectorStore;
  private readonly chains: Map<string, any> = new Map();

  async initialize(): Promise<void> {
    this.llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "gpt-3.5-turbo",
      temperature: 0.7,
    });

    // Initialize vector store for retrieval chains
    this.vectorStore = new MemoryVectorStore(
      new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
      })
    );

    // Initialize various chains
    await this.initializeChains();
  }

  private async initializeChains(): Promise<void> {
    // 1. Simple LLM Chain
    const simplePrompt = PromptTemplate.fromTemplate(
      "You are a helpful programming assistant. Answer this question: {question}"
    );
    const simpleChain = RunnableSequence.from([
      simplePrompt,
      this.llm,
      new StringOutputParser(),
    ]);
    this.chains.set("simple", simpleChain);

    // 2. Conversation Chain (Modern approach)
    const conversationPrompt = PromptTemplate.fromTemplate(
      "The following is a friendly conversation between a Human and an AI. The AI is helpful, creative, clever, and very friendly.\n\nCurrent conversation:\n{history}\nHuman: {input}\nAI:"
    );

    const conversationChain = RunnableSequence.from([
      conversationPrompt,
      this.llm,
      new StringOutputParser(),
    ]);
    this.chains.set("conversation", conversationChain);

    // 3. Retrieval QA Chain (Modern approach)
    const retrievalPrompt = PromptTemplate.fromTemplate(
      "Use the following context to answer the question. If you don't know the answer, just say that you don't know.\n\nContext:\n{context}\n\nQuestion: {question}\n\nAnswer:"
    );

    const retrievalChain = RunnableSequence.from([
      {
        context: this.vectorStore.asRetriever(),
        question: (input: any) => input.question,
      },
      retrievalPrompt,
      this.llm,
      new StringOutputParser(),
    ]);
    this.chains.set("retrieval", retrievalChain);

    // 4. Custom Chain with RunnableSequence
    const customPrompt = PromptTemplate.fromTemplate(
      "Analyze the following text and provide a summary in exactly 3 bullet points:\n\n{text}\n\nSummary:"
    );
    const customChain = RunnableSequence.from([
      customPrompt,
      this.llm,
      new StringOutputParser(),
    ]);
    this.chains.set("custom", customChain);

    // 5. Multi-step Chain
    const step1Prompt = PromptTemplate.fromTemplate(
      "Extract the main topic from this text: {text}\n\nTopic:"
    );
    const step2Prompt = PromptTemplate.fromTemplate(
      'Based on the topic "{topic}", generate 3 related questions that someone might ask.\n\nQuestions:'
    );

    const multiStepChain = RunnableSequence.from([
      {
        topic: RunnableSequence.from([
          step1Prompt,
          this.llm,
          new StringOutputParser(),
        ]),
        text: (input: any) => input.text,
      },
      step2Prompt,
      this.llm,
      new StringOutputParser(),
    ]);
    this.chains.set("multiStep", multiStepChain);

    // 6. Conditional Chain
    const conditionalPrompt = PromptTemplate.fromTemplate(
      'Analyze this text and determine if it\'s technical or non-technical. Respond with only "technical" or "non-technical":\n\n{text}'
    );
    const conditionalChain = RunnableSequence.from([
      conditionalPrompt,
      this.llm,
      new StringOutputParser(),
    ]);
    this.chains.set("conditional", conditionalChain);
  }

  async runChain(chainName: string, input: any): Promise<any> {
    const chain = this.chains.get(chainName);
    if (!chain) {
      throw new Error(`Chain '${chainName}' not found`);
    }

    try {
      const result = await chain.invoke(input);
      return result;
    } catch (error) {
      console.error(`Error running chain '${chainName}':`, error);
      throw error;
    }
  }

  async createCustomChain(
    promptTemplate: string,
    _inputVariables: string[]
  ): Promise<string> {
    const customPrompt = PromptTemplate.fromTemplate(promptTemplate);
    const customChain = RunnableSequence.from([
      customPrompt,
      this.llm,
      new StringOutputParser(),
    ]);

    const chainName = `custom_${Date.now()}`;
    this.chains.set(chainName, customChain);

    console.log(`✅ Created custom chain: ${chainName}`);
    return chainName;
  }

  async getChainInfo(chainName: string): Promise<{
    name: string;
    type: string;
    inputSchema?: any;
    description?: string;
  }> {
    const chain = this.chains.get(chainName);
    if (!chain) {
      throw new Error(`Chain '${chainName}' not found`);
    }

    return {
      name: chainName,
      type: chain.constructor.name,
      inputSchema: chain.prompt?.inputVariables,
      description: chain.prompt?.template?.substring(0, 100) + "...",
    };
  }
}
