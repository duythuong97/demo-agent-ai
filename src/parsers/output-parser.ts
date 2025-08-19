import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { StructuredOutputParser } from "@langchain/core/output_parsers";
import { CommaSeparatedListOutputParser } from "@langchain/core/output_parsers";
import { z } from "zod";

export class OutputParser {
  private llm!: ChatOpenAI;
  private parsers: Map<string, any> = new Map();

  async initialize(): Promise<void> {
    this.llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "gpt-3.5-turbo",
      temperature: 0.1,
    });

    await this.initializeParsers();
  }

  private async initializeParsers(): Promise<void> {
    // 1. String Output Parser
    this.parsers.set("string", new StringOutputParser());

    // 2. Structured Output Parser with Zod schema
    const personSchema = z.object({
      name: z.string().describe("The person's name"),
      age: z.number().describe("The person's age"),
      occupation: z.string().describe("The person's occupation"),
      hobbies: z.array(z.string()).describe("A list of the person's hobbies"),
    });

    const structuredParser = StructuredOutputParser.fromZodSchema(personSchema);
    this.parsers.set("structured", structuredParser);

    // 3. Comma Separated List Parser
    this.parsers.set("list", new CommaSeparatedListOutputParser());

    // 4. Custom Number Parser
    const numberParser = new StringOutputParser().pipe((output: string) => {
      const match = output.match(/\d+/);
      return match ? parseInt(match[0], 10) : null;
    });
    this.parsers.set("number", numberParser);

    // 5. Boolean Parser
    const booleanParser = new StringOutputParser().pipe((output: string) => {
      const lower = output.toLowerCase();
      if (
        lower.includes("yes") ||
        lower.includes("true") ||
        lower.includes("correct")
      ) {
        return true;
      } else if (
        lower.includes("no") ||
        lower.includes("false") ||
        lower.includes("incorrect")
      ) {
        return false;
      }
      return null;
    });
    this.parsers.set("boolean", booleanParser);

    // 6. JSON Parser
    const jsonParser = new StringOutputParser().pipe((output: string) => {
      try {
        // Try to extract JSON from the output
        const jsonMatch = output.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        return null;
      } catch (error) {
        return null;
      }
    });
    this.parsers.set("json", jsonParser);

    // 7. Email Parser
    const emailParser = new StringOutputParser().pipe((output: string) => {
      const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
      const match = output.match(emailRegex);
      return match ? match[0] : null;
    });
    this.parsers.set("email", emailParser);

    // 8. URL Parser
    const urlParser = new StringOutputParser().pipe((output: string) => {
      const urlRegex = /https?:\/\/[^\s]+/g;
      const matches = output.match(urlRegex);
      return matches || [];
    });
    this.parsers.set("url", urlParser);

    console.log(`🔍 Initialized ${this.parsers.size} output parsers`);
  }

  async parseWithParser(
    parserName: string,
    prompt: PromptTemplate,
    input: any
  ): Promise<any> {
    const parser = this.parsers.get(parserName);
    if (!parser) {
      throw new Error(`Parser '${parserName}' not found`);
    }

    try {
      const chain = RunnableSequence.from([prompt, this.llm, parser]);
      const result = await chain.invoke(input);
      return result;
    } catch (error) {
      console.error(`Error parsing with '${parserName}':`, error);
      throw error;
    }
  }



  async createCustomParser(
    name: string,
    parserFunction: (input: any) => any
  ): Promise<void> {
    const customParser = new StringOutputParser().pipe(parserFunction);
    this.parsers.set(name, customParser);

    console.log(`✅ Created custom parser: ${name}`);
  }

  async getParserInfo(parserName: string): Promise<{
    name: string;
    type: string;
    description: string;
  }> {
    const parser = this.parsers.get(parserName);
    if (!parser) {
      throw new Error(`Parser '${parserName}' not found`);
    }

    return {
      name: parserName,
      type: parser.constructor.name,
      description: `Parser for ${parserName} output format`,
    };
  }

  listParsers(): string[] {
    return Array.from(this.parsers.keys());
  }
}
