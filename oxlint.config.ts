import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [
    ...cloudflare.ignorePatterns,
    '**/dist/**',
    '**/coverage/**',
    'e2e/playwright-report/**',
    'e2e/test-results/**',
  ],
  overrides: [
    {
      // React event handlers may be async; handlers catch their own rejections.
      files: ['client/**/*.jsx'],
      rules: {
        'typescript/no-misused-promises': [
          'error',
          { checksVoidReturn: { attributes: false } },
        ],
      },
    },
  ],
});
