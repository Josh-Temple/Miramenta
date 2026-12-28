import path from 'node:path';
import { atlasPlugin } from './scripts/dev-api.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  server: { port: 3001, host: '127.0.0.1' },
  plugins: [react(), tailwindcss(), atlasPlugin()],
  // Let browsers cache the reference material independently of UI and code changes.
  build: {
    rollupOptions: {
      input: { index: path.resolve('index.html'), studio: path.resolve('studio/index.html') },
      output: {
        manualChunks: { atlas: ['./data/entries.json', './data/lessons.json', './data/glossary.json'] },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), 'src'),
    },
  },
});
