import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['scripts/simular.test.ts'], testTimeout: 600_000, disableConsoleIntercept: true },
});
