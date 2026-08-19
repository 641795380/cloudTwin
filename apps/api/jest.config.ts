export default {
  displayName: 'api',
  preset: '../../jest.preset.js',
  transform: {
    '^.+\\.[tj]sx?$': [
      '@swc-node/jest',
      {
        swcrc: false,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
      },
    ],
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  coverageDirectory: '../../coverage/apps/api',
  testEnvironment: 'node',
  moduleNameMapper: {
    '@language-tutor/shared-types': '<rootDir>/../../libs/shared-types/src/index.ts',
  },
};
