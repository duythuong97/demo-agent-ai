import { ConfigManager } from '../config/config-manager';

describe('ConfigManager', () => {
  let configManager: ConfigManager;

  beforeEach(() => {
    // Reset the singleton instance for each test
    (ConfigManager as any).instance = undefined;
    configManager = ConfigManager.getInstance();
  });

  describe('getInstance', () => {
    it('should return the same instance on multiple calls', () => {
      const instance1 = ConfigManager.getInstance();
      const instance2 = ConfigManager.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('getConfig', () => {
    it('should return a valid configuration object', () => {
      const config = configManager.getConfig();

      expect(config).toHaveProperty('openai');
      expect(config).toHaveProperty('app');
      expect(config).toHaveProperty('security');
      expect(config).toHaveProperty('performance');

      expect(config.openai).toHaveProperty('apiKey');
      expect(config.openai).toHaveProperty('modelName');
      expect(config.openai).toHaveProperty('temperature');
      expect(config.openai).toHaveProperty('maxTokens');
    });
  });

  describe('getOpenAIConfig', () => {
    it('should return OpenAI configuration', () => {
      const openAIConfig = configManager.getOpenAIConfig();

      expect(openAIConfig).toHaveProperty('apiKey');
      expect(openAIConfig).toHaveProperty('modelName');
      expect(openAIConfig).toHaveProperty('temperature');
      expect(openAIConfig).toHaveProperty('maxTokens');
    });
  });

  describe('getSecurityConfig', () => {
    it('should return security configuration', () => {
      const securityConfig = configManager.getSecurityConfig();

      expect(securityConfig).toHaveProperty('allowedCommands');
      expect(securityConfig).toHaveProperty('restrictedPaths');
      expect(securityConfig).toHaveProperty('maxFileSize');

      expect(Array.isArray(securityConfig.allowedCommands)).toBe(true);
      expect(Array.isArray(securityConfig.restrictedPaths)).toBe(true);
      expect(typeof securityConfig.maxFileSize).toBe('number');
    });
  });

  describe('isDemoMode', () => {
    it('should return a boolean value', () => {
      const isDemoMode = configManager.isDemoMode();
      expect(typeof isDemoMode).toBe('boolean');
    });
  });
});
