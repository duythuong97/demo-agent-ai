# LangChain Demo

A comprehensive and production-ready LangChain implementation built with TypeScript, showcasing AI agents, tools, memory, vector stores, chains, prompts, and output parsing capabilities with enhanced security, logging, and configuration management.

## 🚀 Core Features

### 🔧 **Tool Management**
- **Command Execution**: Run shell commands directly from the AI agent
- **File Operations**: Read, write, and list files/directories
- **System Information**: Get OS, Node.js version, and system details
- **Calculator**: Perform mathematical calculations

### 🧠 **Memory Management**
- **Conversation Memory**: Maintain chat history across sessions
- **Vector Memory**: Semantic search through conversation history
- **Memory Statistics**: Track usage patterns and entry counts
- **Memory Summarization**: AI-powered conversation summaries

### 🗄️ **Vector Store**
- **Document Storage**: Store and retrieve documents with embeddings
- **Semantic Search**: Find relevant content using natural language
- **Category Filtering**: Organize documents by categories and tags
- **Text Chunking**: Automatic document splitting for better retrieval

### ⛓️ **Chains**
- **LLM Chains**: Simple question-answer chains
- **Conversation Chains**: Maintain context across interactions
- **Retrieval QA Chains**: Answer questions using stored documents
- **Multi-step Chains**: Complex reasoning with multiple steps
- **Custom Chains**: Create your own chain patterns

### 📝 **Prompt Templates**
- **Basic Templates**: Simple text-based prompts
- **Chat Templates**: Multi-message conversation prompts
- **Few-shot Learning**: Examples-based prompting
- **Structured Output**: JSON and formatted responses
- **Conditional Prompts**: Context-aware responses
- **Role-based Prompts**: Expert persona simulation

### 🔍 **Output Parsing**
- **String Parsing**: Basic text extraction
- **Structured Parsing**: JSON and object parsing with Zod schemas
- **List Parsing**: Comma-separated value extraction
- **Type Parsing**: Number, boolean, email, and URL extraction
- **Output Fixing**: Automatic correction of malformed outputs
- **Custom Parsers**: Create your own parsing logic

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd langchain-demo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```

   Edit `.env` and add your OpenAI API key:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Build the project**
   ```bash
   npm run build
   ```

5. **Run the interactive demo**
   ```bash
   npm run demo
   ```

6. **Or test basic functionality**
   ```bash
   npm run dev src/test.ts
   ```

## 🎯 Usage

### **Basic Usage**
```typescript
import LangChainCore from './src/index';

async function main() {
  const langchain = new LangChainCore();
  await langchain.initialize();

  const response = await langchain.processInput("Hello, how are you?");
  console.log(response);
}

main().catch(console.error);
```

### **Advanced Usage**
```typescript
import { AIAgent, MemoryManager, ToolManager } from './src/index';

async function advancedExample() {
  const memoryManager = new MemoryManager();
  const toolManager = new ToolManager();

  await memoryManager.initialize();
  await toolManager.initialize();

  // Add to memory
  await memoryManager.addToMemory("user", "What is TypeScript?");

  // Search memory
  const results = await memoryManager.searchMemory("TypeScript", 3);

  // Use tools
  const tools = toolManager.getTools();
  console.log(`Available tools: ${tools.length}`);
}

advancedExample().catch(console.error);
```

## 📁 Project Structure

```
src/
├── agent/           # AI agent implementations
├── memory/          # Memory management
├── tools/           # Tool definitions and management
├── chains/          # Chain implementations
├── prompts/         # Prompt template management
├── parsers/         # Output parsing utilities
├── vector-store/    # Vector store management
├── providers/       # Custom provider implementations
├── config/          # Configuration management
├── utils/           # Utility classes (logger, security)
├── demo.ts          # Interactive demo application
├── test.ts          # Basic functionality test
└── index.ts         # Main entry point and exports
```

## 🔧 API Reference

### LangChainCore
Main class that provides a unified interface to all components.

#### Methods
- `initialize()`: Initialize all components
- `processInput(input: string)`: Process user input and return response
- `getMemoryManager()`: Access memory management
- `getToolManager()`: Access tool management
- `getChainManager()`: Access chain management
- `getPromptManager()`: Access prompt management
- `getOutputParser()`: Access output parsing
- `getVectorStoreManager()`: Access vector store management

### ConfigManager
Singleton class for managing application configuration.

#### Methods
- `getInstance()`: Get the singleton instance
- `getConfig()`: Get complete configuration
- `getOpenAIConfig()`: Get OpenAI-specific configuration
- `getSecurityConfig()`: Get security settings
- `isDemoMode()`: Check if demo mode is enabled

### Logger
Singleton class for consistent logging throughout the application.

#### Methods
- `getInstance()`: Get the singleton instance
- `info(message, context?)`: Log info message
- `warn(message, context?)`: Log warning message
- `error(message, context?, error?)`: Log error message
- `success(message, context?)`: Log success message
- `demo(message)`: Log demo-specific message

### SecurityManager
Singleton class for security validation and sanitization.

#### Methods
- `getInstance()`: Get the singleton instance
- `validateCommand(command)`: Validate command execution
- `validateFileOperation(operation, filepath, content?)`: Validate file operations
- `sanitizePath(filepath)`: Sanitize file paths
- `isContentSafe(content)`: Check content safety

### MemoryManager
Manages conversation memory and vector-based semantic search.

#### Methods
- `addToMemory(role, content)`: Add entry to memory
- `getMemory()`: Get conversation history
- `searchMemory(query, limit)`: Search memory semantically
- `getMemoryStats()`: Get memory statistics
- `clearMemory()`: Clear all memory
- `summarizeMemory()`: Generate memory summary

### ToolManager
Manages available tools for the AI agent.

#### Methods
- `getTools()`: Get all available tools
- `initialize()`: Initialize tool definitions

### ChainManager
Manages different types of chains for processing.

#### Methods
- `runChain(chainName, input)`: Run a specific chain
- `createCustomChain(template, variables)`: Create custom chain
- `getChainInfo(chainName)`: Get chain information

## 🛡️ Security Features

- **Command Validation**: Only allows execution of predefined safe commands
- **Path Sanitization**: Prevents directory traversal attacks
- **Content Validation**: Checks for potentially dangerous content
- **File Size Limits**: Prevents large file operations
- **Restricted Paths**: Blocks access to sensitive system directories

## 🚀 Performance Features

- **Configuration Management**: Centralized settings with validation
- **Structured Logging**: Consistent logging with different levels
- **Caching Support**: Configurable caching for improved performance
- **Error Handling**: Comprehensive error handling and reporting

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run linting: `npm run lint`
6. Format code: `npm run format`
7. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
