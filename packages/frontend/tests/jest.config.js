module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/setup.ts'],
  
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': ['babel-jest', {
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }],
        ['@babel/preset-react', { runtime: 'automatic' }],
        '@babel/preset-typescript',
      ],
    }],
  },
  
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/../src/$1',
    '^@/components/(.*)$': '<rootDir>/../src/components/$1',
    '^@/hooks/(.*)$': '<rootDir>/../src/hooks/$1',
    '^@/lib/(.*)$': '<rootDir>/../src/lib/$1',
    '^@/generated/(.*)$': '<rootDir>/../src/generated/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/__mocks__/fileMock.js',
  },
  
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  
  testMatch: ['<rootDir>/**/*.test.{ts,tsx}'],

  transformIgnorePatterns: [
    'node_modules/(?!(@connectrpc|@bufbuild)/)',
  ],
  
  collectCoverageFrom: [
    '../src/**/*.{js,jsx,ts,tsx}',
    '!../src/**/*.d.ts',
    '!../src/generated/**/*',
  ],
}