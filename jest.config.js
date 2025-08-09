module.exports = {
  setupFilesAfterEnv: ['<rootDir>/__tests__/setup/test-mocks.js'],
  projects: [
    {
      displayName: 'client',
      testEnvironment: 'jsdom',
      roots: ['<rootDir>/client'],
      testMatch: ['<rootDir>/client/**/__tests__/**/*.js', '<rootDir>/client/**/?(*.)+(spec|test).js'],
      collectCoverageFrom: ['client/**/*.js', '!**/node_modules/**', '!**/dist/**'],
      setupFilesAfterEnv: ['<rootDir>/__tests__/setup/test-mocks.js']
    },
    {
      displayName: 'server',
      testEnvironment: 'node',
      roots: ['<rootDir>/server'],
      testMatch: ['<rootDir>/server/**/__tests__/**/*.js', '<rootDir>/server/**/?(*.)+(spec|test).js'],
      collectCoverageFrom: ['server/**/*.js', '!**/node_modules/**'],
      setupFilesAfterEnv: ['<rootDir>/__tests__/setup/test-mocks.js']
    },
    {
      displayName: 'shared',
      testEnvironment: 'node',
      roots: ['<rootDir>/shared'],
      testMatch: ['<rootDir>/shared/**/__tests__/**/*.js', '<rootDir>/shared/**/?(*.)+(spec|test).js'],
      collectCoverageFrom: ['shared/**/*.js', '!**/node_modules/**'],
      setupFilesAfterEnv: ['<rootDir>/__tests__/setup/test-mocks.js']
    },
    {
      displayName: 'integration',
      testEnvironment: 'node',
      roots: ['<rootDir>/__tests__'],
      testMatch: ['<rootDir>/__tests__/**/*.test.js'],
      collectCoverageFrom: ['client/**/*.js', 'server/**/*.js', '!**/node_modules/**'],
      setupFilesAfterEnv: ['<rootDir>/__tests__/setup/test-mocks.js']
    }
  ]
};