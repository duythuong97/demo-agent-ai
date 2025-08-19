import { LangChainCore } from './index';
import { Logger } from './utils/logger';
import { ConfigManager } from './config/config-manager';

async function testBasicSetup() {
  const logger = Logger.getInstance();
  const configManager = ConfigManager.getInstance();

  try {
    logger.info('Starting basic setup test...', 'Test');

    // Test configuration
    const config = configManager.getConfig();
    logger.info(`OpenAI model: ${config.openai.modelName}`, 'Test');

    // Test LangChain initialization
    const langchain = new LangChainCore();
    await langchain.initialize();

    logger.success('Basic setup test completed successfully!', 'Test');

    // Test simple input processing
    const response = await langchain.processInput('Hello, how are you?');
    logger.info(`Agent response: ${response.substring(0, 100)}...`, 'Test');

  } catch (error) {
    logger.error('Basic setup test failed', 'Test', error as Error);
    throw error;
  }
}

if (require.main === module) {
  testBasicSetup().catch(console.error);
}
