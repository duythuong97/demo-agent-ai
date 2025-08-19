import {
  PromptTemplate,
  ChatPromptTemplate,
  SystemMessagePromptTemplate,
  HumanMessagePromptTemplate,
  FewShotPromptTemplate,
} from "@langchain/core/prompts";
import { ChatOpenAI } from "@langchain/openai";

export class PromptManager {
  private readonly prompts: Map<
    string,
    PromptTemplate | ChatPromptTemplate | FewShotPromptTemplate
  > = new Map();
  private llm!: ChatOpenAI;

  async initialize(): Promise<void> {
    this.llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "gpt-3.5-turbo",
      temperature: 0.7,
    });

    await this.initializePrompts();
  }

  private async initializePrompts(): Promise<void> {
    // 1. Basic Prompt Template
    const basicPrompt = PromptTemplate.fromTemplate(
      "You are a helpful AI assistant. Answer this question: {question}"
    );
    this.prompts.set("basic", basicPrompt);

    // 2. Chat Prompt Template
    const chatPrompt = ChatPromptTemplate.fromMessages([
      SystemMessagePromptTemplate.fromTemplate(
        "You are an expert programming tutor. Help the user with their coding questions."
      ),
      HumanMessagePromptTemplate.fromTemplate(
        "I have a question about {topic}: {question}"
      ),
    ]);
    this.prompts.set("chat", chatPrompt);

    // 3. Few-shot Prompt Template
    const examples = [
      {
        input: "What is a variable?",
        output:
          "A variable is a container that stores data values in programming.",
      },
      {
        input: "What is a function?",
        output:
          "A function is a reusable block of code that performs a specific task.",
      },
      {
        input: "What is a loop?",
        output:
          "A loop is a control structure that repeats a block of code multiple times.",
      },
    ];

    const examplePrompt = PromptTemplate.fromTemplate(
      "Input: {input}\nOutput: {output}"
    );

    const fewShotPrompt = new FewShotPromptTemplate({
      examples,
      examplePrompt,
      prefix:
        "You are a programming tutor. Here are some examples of questions and answers:",
      suffix: "Now answer this question: {question}",
      inputVariables: ["question"],
    });
    this.prompts.set("fewShot", fewShotPrompt);

    // 4. Structured Output Prompt
    const structuredPrompt = PromptTemplate.fromTemplate(
      `Analyze the following text and provide a structured response in JSON format:

Text: {text}

Please respond with a JSON object containing:
- main_topic: The main topic of the text
- key_points: An array of 3 key points
- sentiment: The overall sentiment (positive, negative, or neutral)
- complexity: The complexity level (beginner, intermediate, or advanced)

Response:`
    );
    this.prompts.set("structured", structuredPrompt);

    // 5. Conditional Prompt
    const conditionalPrompt = PromptTemplate.fromTemplate(
      `Based on the user's expertise level, provide an appropriate response:

User Level: {level}
Question: {question}

If the user is a beginner, provide a simple explanation with examples.
If the user is intermediate, provide a detailed explanation with best practices.
If the user is advanced, provide an in-depth analysis with advanced concepts.

Response:`
    );
    this.prompts.set("conditional", conditionalPrompt);

    // 6. Multi-step Prompt
    const multiStepPrompt = PromptTemplate.fromTemplate(
      `Follow these steps to answer the question:

Step 1: Analyze the question "{question}"
Step 2: Identify the key concepts involved
Step 3: Provide a step-by-step explanation
Step 4: Give a practical example
Step 5: Summarize the key takeaways

Question: {question}
Answer:`
    );
    this.prompts.set("multiStep", multiStepPrompt);

    // 7. Role-based Prompt
    const rolePrompt = PromptTemplate.fromTemplate(
      `You are a {role} with expertise in {domain}.

Context: {context}
Question: {question}

Respond as a {role} would, using appropriate terminology and providing insights relevant to your expertise.

Response:`
    );
    this.prompts.set("role", rolePrompt);

    // 8. Chain of Thought Prompt
    const chainOfThoughtPrompt = PromptTemplate.fromTemplate(
      `Let's approach this step by step:

Question: {question}

Let me think through this:
1) First, I need to understand what is being asked
2) Then, I'll identify the key concepts
3) Next, I'll break down the problem
4) Finally, I'll provide a comprehensive answer

My reasoning:
{reasoning}

Based on this reasoning, here's my answer:`
    );
    this.prompts.set("chainOfThought", chainOfThoughtPrompt);
  }

  getPrompt(
    promptName: string
  ): PromptTemplate | ChatPromptTemplate | FewShotPromptTemplate | null {
    return this.prompts.get(promptName) || null;
  }

  getAgentPrompt(): ChatPromptTemplate {
    return ChatPromptTemplate.fromMessages([
      SystemMessagePromptTemplate.fromTemplate(
        `You are a helpful AI assistant with access to various tools. You can:

1. Execute shell commands to interact with the system
2. Read and write files
3. List directory contents
4. Get system information
5. Perform calculations
6. Get weather information (mock data)

When a user asks you to do something that requires a tool, use the appropriate tool. Always explain what you're doing and provide helpful responses.`
      ),
      HumanMessagePromptTemplate.fromTemplate(
        `Current conversation:
{chat_history}

Human: {input}
AI:`
      ),
    ]);
  }



  async createCustomPrompt(
    template: string,
    _inputVariables: string[]
  ): Promise<string> {
    const customPrompt = PromptTemplate.fromTemplate(template);
    const promptName = `custom_${Date.now()}`;
    this.prompts.set(promptName, customPrompt);

    return promptName;
  }

  async getPromptInfo(promptName: string): Promise<{
    name: string;
    type: string;
    inputVariables: string[];
    template: string;
  }> {
    const prompt = this.prompts.get(promptName);
    if (!prompt) {
      throw new Error(`Prompt '${promptName}' not found`);
    }

    return {
      name: promptName,
      type: prompt.constructor.name,
      inputVariables: prompt.inputVariables,
      template: prompt.templateFormat,
    };
  }

  listPrompts(): string[] {
    return Array.from(this.prompts.keys());
  }
}
