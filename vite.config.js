import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative asset paths: works from any sub-path (GitHub Pages, a folder, …)
  server: { port: 5173 },
  build: { target: 'es2022', sourcemap: true },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
