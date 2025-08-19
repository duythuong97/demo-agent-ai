#!/usr/bin/env ts-node

import chalk from 'chalk';
import inquirer from 'inquirer';
import ora from 'ora';
import { LangChainCore } from './index';
import { Logger } from './utils/logger';
import { ConfigManager } from './config/config-manager';

class LangChainDemo {
  private langchain!: LangChainCore;
  private logger: Logger;
  private configManager: ConfigManager;

  constructor() {
    this.logger = Logger.getInstance();
    this.configManager = ConfigManager.getInstance();
  }

  async initialize(): Promise<void> {
    const spinner = ora('Initializing LangChain Demo...').start();

    try {
      this.langchain = new LangChainCore();
      await this.langchain.initialize();

      spinner.succeed('LangChain Demo initialized successfully!');
      this.logger.success('Demo environment ready', 'Demo');
    } catch (error) {
      spinner.fail('Failed to initialize LangChain Demo');
      this.logger.error('Initialization failed', 'Demo', error as Error);
      throw error;
    }
  }

  async showMainMenu(): Promise<void> {
    console.log(chalk.cyan('\n🚀 LangChain Demo - Main Menu'));
    console.log(chalk.gray('='.repeat(50)));

    const { choice } = await inquirer.prompt([
      {
        type: 'list',
        name: 'choice',
        message: 'What would you like to explore?',
        choices: [
          { name: '🤖 AI Agent Demo', value: 'agent' },
          { name: '🔧 Tools Demo', value: 'tools' },
          { name: '🧠 Memory Demo', value: 'memory' },
          { name: '⛓️  Chains Demo', value: 'chains' },
          { name: '📝 Prompts Demo', value: 'prompts' },
          { name: '🔍 Output Parsing Demo', value: 'parsers' },
          { name: '🗄️  Vector Store Demo', value: 'vectorstore' },
          { name: '🔄 Interactive Chat', value: 'chat' },
          { name: '📊 System Status', value: 'status' },
          { name: '❌ Exit', value: 'exit' },
        ],
      },
    ]);

    switch (choice) {
      case 'agent':
        await this.agentDemo();
        break;
      case 'tools':
        await this.toolsDemo();
        break;
      case 'memory':
        await this.memoryDemo();
        break;
      case 'chains':
        await this.chainsDemo();
        break;
      case 'prompts':
        await this.promptsDemo();
        break;
      case 'parsers':
        await this.parsersDemo();
        break;
      case 'vectorstore':
        await this.vectorStoreDemo();
        break;
      case 'chat':
        await this.interactiveChat();
        break;
      case 'status':
        await this.systemStatus();
        break;
      case 'exit':
        console.log(chalk.yellow('👋 Thanks for exploring LangChain!'));
        process.exit(0);
    }

    // Return to main menu
    await this.showMainMenu();
  }

  async agentDemo(): Promise<void> {
    console.log(chalk.blue('\n🤖 AI Agent Demo'));
    console.log(chalk.gray('-'.repeat(30)));

    const { input } = await inquirer.prompt([
      {
        type: 'input',
        name: 'input',
        message: 'Ask the AI agent something (it can use tools):',
        default: 'What is the current directory and what files are in it?',
      },
    ]);

    const spinner = ora('Processing with AI agent...').start();

    try {
      const response = await this.langchain.processInput(input);
      spinner.succeed('Agent response received');

      console.log(chalk.green('\n🤖 Agent Response:'));
      console.log(response);
    } catch (error) {
      spinner.fail('Failed to get agent response');
      this.logger.error('Agent demo failed', 'Demo', error as Error);
    }
  }

  async toolsDemo(): Promise<void> {
    console.log(chalk.blue('\n🔧 Tools Demo'));
    console.log(chalk.gray('-'.repeat(30)));

    const toolManager = this.langchain.getToolManager();
    const tools = toolManager.getToolInfo();

    console.log(chalk.yellow('Available Tools:'));
    tools.forEach((tool, index) => {
      console.log(chalk.cyan(`${index + 1}. ${tool.name}`));
      console.log(chalk.gray(`   ${tool.description}`));
    });

    const { toolChoice } = await inquirer.prompt([
      {
        type: 'list',
        name: 'toolChoice',
        message: 'Select a tool to test:',
        choices: tools.map(tool => ({
          name: tool.name,
          value: tool.name,
        })),
      },
    ]);

    // For demo purposes, we'll show how tools work through the agent
    const demoPrompts = {
      execute_command: 'Run the command "ls -la" to list files',
      read_file: 'Read the package.json file',
      write_file: 'Create a test file with some content',
      list_directory: 'List the contents of the current directory',
      system_info: 'Get system information',
      calculator: 'Calculate 15 * 23 + 7',
    };

    const prompt = demoPrompts[toolChoice as keyof typeof demoPrompts] || 'Use the selected tool';

    const spinner = ora(`Testing ${toolChoice}...`).start();

    try {
      const response = await this.langchain.processInput(prompt);
      spinner.succeed(`${toolChoice} test completed`);

      console.log(chalk.green('\n🔧 Tool Result:'));
      console.log(response);
    } catch (error) {
      spinner.fail(`${toolChoice} test failed`);
      this.logger.error('Tool demo failed', 'Demo', error as Error);
    }
  }

  async memoryDemo(): Promise<void> {
    console.log(chalk.blue('\n🧠 Memory Demo'));
    console.log(chalk.gray('-'.repeat(30)));

    const memoryManager = this.langchain.getMemoryManager();

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do with memory?',
        choices: [
          { name: '📝 Add to memory', value: 'add' },
          { name: '🔍 Search memory', value: 'search' },
          { name: '📊 Memory statistics', value: 'stats' },
          { name: '📋 Memory summary', value: 'summary' },
          { name: '🧹 Clear memory', value: 'clear' },
        ],
      },
    ]);

    const spinner = ora('Processing memory operation...').start();

    try {
      switch (action) {
        case 'add':
          const { content } = await inquirer.prompt([
            {
              type: 'input',
              name: 'content',
              message: 'Enter content to add to memory:',
              default: 'This is a test memory entry',
            },
          ]);
          await memoryManager.addToMemory('user', content);
          spinner.succeed('Content added to memory');
          break;

        case 'search':
          const { query } = await inquirer.prompt([
            {
              type: 'input',
              name: 'query',
              message: 'Enter search query:',
              default: 'test',
            },
          ]);
          const results = await memoryManager.searchMemory(query, 3);
          spinner.succeed('Memory search completed');
          console.log(chalk.green('\n🔍 Search Results:'));
          results.forEach((result, index) => {
            console.log(chalk.cyan(`${index + 1}. ${result.pageContent}`));
          });
          break;

        case 'stats':
          const stats = await memoryManager.getMemoryStats();
          spinner.succeed('Memory statistics retrieved');
          console.log(chalk.green('\n📊 Memory Statistics:'));
          console.log(`Total entries: ${stats.totalEntries}`);
          console.log(`User messages: ${stats.userMessages}`);
          console.log(`Assistant messages: ${stats.assistantMessages}`);
          break;

        case 'summary':
          const summary = await memoryManager.summarizeMemory();
          spinner.succeed('Memory summary generated');
          console.log(chalk.green('\n📋 Memory Summary:'));
          console.log(summary);
          break;

        case 'clear':
          await memoryManager.clearMemory();
          spinner.succeed('Memory cleared');
          break;
      }
    } catch (error) {
      spinner.fail('Memory operation failed');
      this.logger.error('Memory demo failed', 'Demo', error as Error);
    }
  }

  async chainsDemo(): Promise<void> {
    console.log(chalk.blue('\n⛓️  Chains Demo'));
    console.log(chalk.gray('-'.repeat(30)));

    const chainManager = this.langchain.getChainManager();

    const { chainType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'chainType',
        message: 'Select a chain type to test:',
        choices: [
          { name: 'Simple LLM Chain', value: 'simple' },
          { name: 'Conversation Chain', value: 'conversation' },
          { name: 'Retrieval QA Chain', value: 'retrieval' },
          { name: 'Custom Chain', value: 'custom' },
          { name: 'Multi-step Chain', value: 'multiStep' },
        ],
      },
    ]);

    const { input } = await inquirer.prompt([
      {
        type: 'input',
        name: 'input',
        message: 'Enter input for the chain:',
        default: chainType === 'simple' ? 'What is TypeScript?' : 'Hello, how are you?',
      },
    ]);

    const spinner = ora(`Running ${chainType} chain...`).start();

    try {
      let result;
      switch (chainType) {
        case 'simple':
          result = await chainManager.runChain('simple', { question: input });
          break;
        case 'conversation':
          result = await chainManager.runChain('conversation', { input, history: '' });
          break;
        case 'retrieval':
          result = await chainManager.runChain('retrieval', { question: input });
          break;
        case 'custom':
          result = await chainManager.runChain('custom', { text: input });
          break;
        case 'multiStep':
          result = await chainManager.runChain('multiStep', { text: input });
          break;
        default:
          throw new Error('Unknown chain type');
      }

      spinner.succeed(`${chainType} chain completed`);
      console.log(chalk.green('\n⛓️  Chain Result:'));
      console.log(result);
    } catch (error) {
      spinner.fail(`${chainType} chain failed`);
      this.logger.error('Chains demo failed', 'Demo', error as Error);
    }
  }

  async promptsDemo(): Promise<void> {
    console.log(chalk.blue('\n📝 Prompts Demo'));
    console.log(chalk.gray('-'.repeat(30)));

    const promptManager = this.langchain.getPromptManager();
    const prompts = promptManager.listPrompts();

    console.log(chalk.yellow('Available Prompt Templates:'));
    prompts.forEach((prompt, index) => {
      console.log(chalk.cyan(`${index + 1}. ${prompt}`));
    });

    const { promptType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'promptType',
        message: 'Select a prompt template to test:',
        choices: prompts.map(prompt => ({
          name: prompt,
          value: prompt,
        })),
      },
    ]);

    const { input } = await inquirer.prompt([
      {
        type: 'input',
        name: 'input',
        message: 'Enter input for the prompt:',
        default: 'Explain programming concepts',
      },
    ]);

    const spinner = ora(`Testing ${promptType} prompt...`).start();

    try {
      const prompt = promptManager.getPrompt(promptType);
      if (!prompt) {
        throw new Error(`Prompt template '${promptType}' not found`);
      }

      // For demo purposes, we'll use the agent to process the prompt
      const response = await this.langchain.processInput(`Use the ${promptType} prompt template to answer: ${input}`);

      spinner.succeed(`${promptType} prompt test completed`);
      console.log(chalk.green('\n📝 Prompt Result:'));
      console.log(response);
    } catch (error) {
      spinner.fail(`${promptType} prompt test failed`);
      this.logger.error('Prompts demo failed', 'Demo', error as Error);
    }
  }

  async parsersDemo(): Promise<void> {
    console.log(chalk.blue('\n🔍 Output Parsing Demo'));
    console.log(chalk.gray('-'.repeat(30)));

    const outputParser = this.langchain.getOutputParser();
    const parsers = outputParser.listParsers();

    console.log(chalk.yellow('Available Parsers:'));
    parsers.forEach((parser, index) => {
      console.log(chalk.cyan(`${index + 1}. ${parser}`));
    });

    const { parserType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'parserType',
        message: 'Select a parser to test:',
        choices: parsers.map(parser => ({
          name: parser,
          value: parser,
        })),
      },
    ]);

    const { input } = await inquirer.prompt([
      {
        type: 'input',
        name: 'input',
        message: 'Enter text to parse:',
        default: parserType === 'json' ? '{"name": "John", "age": 30}' : 'apple, banana, orange',
      },
    ]);

    const spinner = ora(`Testing ${parserType} parser...`).start();

    try {
      // For demo purposes, we'll show parser capabilities
      const response = await this.langchain.processInput(`Parse this text using ${parserType} format: ${input}`);

      spinner.succeed(`${parserType} parser test completed`);
      console.log(chalk.green('\n🔍 Parser Result:'));
      console.log(response);
    } catch (error) {
      spinner.fail(`${parserType} parser test failed`);
      this.logger.error('Parsers demo failed', 'Demo', error as Error);
    }
  }

  async vectorStoreDemo(): Promise<void> {
    console.log(chalk.blue('\n🗄️  Vector Store Demo'));
    console.log(chalk.gray('-'.repeat(30)));

    const vectorStoreManager = this.langchain.getVectorStoreManager();

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do with the vector store?',
        choices: [
          { name: '📝 Add document', value: 'add' },
          { name: '🔍 Search documents', value: 'search' },
          { name: '📊 Vector store stats', value: 'stats' },
        ],
      },
    ]);

    const spinner = ora('Processing vector store operation...').start();

    try {
      switch (action) {
        case 'add':
          const { title, content, category } = await inquirer.prompt([
            {
              type: 'input',
              name: 'title',
              message: 'Document title:',
              default: 'Sample Document',
            },
            {
              type: 'input',
              name: 'content',
              message: 'Document content:',
              default: 'This is a sample document about artificial intelligence and machine learning.',
            },
            {
              type: 'input',
              name: 'category',
              message: 'Document category:',
              default: 'technology',
            },
          ]);

          const document = {
            id: `doc_${Date.now()}`,
            title,
            content,
            category,
            tags: ['demo', 'sample'],
            createdAt: new Date(),
          };

          await vectorStoreManager.addDocument(document);
          spinner.succeed('Document added to vector store');
          break;

        case 'search':
          const { query } = await inquirer.prompt([
            {
              type: 'input',
              name: 'query',
              message: 'Enter search query:',
              default: 'artificial intelligence',
            },
          ]);

          const results = await vectorStoreManager.searchDocuments(query, 3);
          spinner.succeed('Vector store search completed');
          console.log(chalk.green('\n🔍 Search Results:'));
          results.forEach((result, index) => {
            console.log(chalk.cyan(`${index + 1}. ${result.pageContent}`));
            console.log(chalk.gray(`   Metadata: ${JSON.stringify(result.metadata)}`));
          });
          break;

        case 'stats':
          const stats = await vectorStoreManager.getVectorStoreStats();
          spinner.succeed('Vector store statistics retrieved');
          console.log(chalk.green('\n📊 Vector Store Statistics:'));
          console.log(`Total documents: ${stats.totalDocuments}`);
          console.log(`Total chunks: ${stats.totalChunks}`);
          console.log(`Categories: ${stats.categories.join(', ')}`);
          console.log(`Tags: ${stats.tags.join(', ')}`);
          break;
      }
    } catch (error) {
      spinner.fail('Vector store operation failed');
      this.logger.error('Vector store demo failed', 'Demo', error as Error);
    }
  }

  async interactiveChat(): Promise<void> {
    console.log(chalk.blue('\n🔄 Interactive Chat'));
    console.log(chalk.gray('-'.repeat(30)));
    console.log(chalk.yellow('Type "exit" to return to main menu'));

    while (true) {
      const { input } = await inquirer.prompt([
        {
          type: 'input',
          name: 'input',
          message: 'You:',
        },
      ]);

      if (input.toLowerCase() === 'exit') {
        break;
      }

      const spinner = ora('Thinking...').start();

      try {
        const response = await this.langchain.processInput(input);
        spinner.succeed('Response received');

        console.log(chalk.green('\n🤖 Assistant:'));
        console.log(response);
        console.log(chalk.gray('-'.repeat(30)));
      } catch (error) {
        spinner.fail('Failed to get response');
        this.logger.error('Interactive chat failed', 'Demo', error as Error);
      }
    }
  }

  async systemStatus(): Promise<void> {
    console.log(chalk.blue('\n📊 System Status'));
    console.log(chalk.gray('-'.repeat(30)));

    const toolManager = this.langchain.getToolManager();
    const memoryManager = this.langchain.getMemoryManager();
    const vectorStoreManager = this.langchain.getVectorStoreManager();

    try {
      const memoryStats = await memoryManager.getMemoryStats();
      const vectorStoreStats = await vectorStoreManager.getVectorStoreStats();

      console.log(chalk.yellow('🔧 Tools:'));
      console.log(`  Available tools: ${toolManager.getToolCount()}`);

      console.log(chalk.yellow('\n🧠 Memory:'));
      console.log(`  Total entries: ${memoryStats.totalEntries}`);
      console.log(`  User messages: ${memoryStats.userMessages}`);
      console.log(`  Assistant messages: ${memoryStats.assistantMessages}`);

      console.log(chalk.yellow('\n🗄️  Vector Store:'));
      console.log(`  Total documents: ${vectorStoreStats.totalDocuments}`);
      console.log(`  Total chunks: ${vectorStoreStats.totalChunks}`);
      console.log(`  Categories: ${vectorStoreStats.categories.length}`);

      console.log(chalk.yellow('\n⚙️  Configuration:'));
      console.log(`  Demo mode: ${this.configManager.isDemoMode() ? 'Enabled' : 'Disabled'}`);
      console.log(`  Verbose logging: ${this.configManager.isVerboseLoggingEnabled() ? 'Enabled' : 'Disabled'}`);
      console.log(`  Cache enabled: ${this.configManager.isCacheEnabled() ? 'Enabled' : 'Disabled'}`);

    } catch (error) {
      this.logger.error('Failed to get system status', 'Demo', error as Error);
    }
  }
}

async function main() {
  console.log(chalk.cyan('🚀 Welcome to LangChain Demo!'));
  console.log(chalk.gray('A comprehensive showcase of LangChain features\n'));

  const demo = new LangChainDemo();

  try {
    await demo.initialize();
    await demo.showMainMenu();
  } catch (error) {
    console.error(chalk.red('❌ Demo failed to start:'), error);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}
