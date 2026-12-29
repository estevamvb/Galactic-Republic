import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Caminhos relativos: funciona em qualquer nome de repositório no GitHub Pages.
  base: './',
  plugins: [react()],
  test: { include: ['tests/**/*.test.ts'] },
});
