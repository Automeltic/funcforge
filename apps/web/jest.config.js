/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src', '<rootDir>/test'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { isolatedModules: true, tsconfig: 'tsconfig.json' }],
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@funcforge/shared$': '<rootDir>/../../packages/shared/src/index.ts',
    '\\.(css|less|scss)$': '<rootDir>/test/style-mock.js',
  },
  setupFilesAfterEnv: ['<rootDir>/test/jest.setup.ts'],
  testRegex: '.*\\.spec\\.tsx?$',
};