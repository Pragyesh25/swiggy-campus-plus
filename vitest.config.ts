import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@campus-plus/pricing': path.resolve(__dirname, 'packages/pricing/src/index.ts'),
      '@campus-plus/finance': path.resolve(__dirname, 'packages/finance/src/index.ts'),
      '@campus-plus/schemas': path.resolve(__dirname, 'packages/schemas/src/index.ts'),
      '@campus-plus/sim': path.resolve(__dirname, 'packages/sim/src/index.ts'),
      '@campus-plus/mcp': path.resolve(__dirname, 'packages/mcp/src/index.ts'),
      '@': path.resolve(__dirname, 'apps/web'),
    },
  },
  test: {
    environment: 'node',
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['packages/pricing/src/**/*.ts', 'packages/finance/src/**/*.ts'],
    },
  },
});
