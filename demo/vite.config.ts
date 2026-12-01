import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const src = (p: string) => fileURLToPath(new URL('../src/' + p, import.meta.url));
export default defineConfig({
  base: './',
  resolve: { alias: [
    { find: 'orbforge/style.css', replacement: src('style.css') },
    { find: /^orbforge$/, replacement: src('index.ts') },
  ] },
  server: { host: '0.0.0.0', port: 5174 },
});
