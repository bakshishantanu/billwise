import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
    // One in-memory MongoDB replica set is shared by every test file in a run.
    globalSetup: ['./test/setup/memoryReplSet.js'],
    hookTimeout: 120_000,
    testTimeout: 30_000,
  },
});
