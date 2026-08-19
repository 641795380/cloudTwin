export default {
  displayName: 'web',
  preset: '../../jest.preset.js',
  transform: {
    '^.+\\.[tj]sx?$': ['babel-jest', { presets: ['next/babel'] }],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  coverageDirectory: '../../coverage/apps/web',
  testEnvironment: 'jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '@language-tutor/shared-types': '<rootDir>/../../libs/shared-types/src/index.ts',
    '@language-tutor/ui': '<rootDir>/../../libs/ui/src/index.ts',
  },
  setupFilesAfterEnv: ['@testing-library/jest-dom'],
};
