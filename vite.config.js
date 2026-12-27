import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: 'frontend',
  publicDir: 'public',
  base: '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'app/vendor',
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      input: {
        landing: resolve(process.cwd(), 'frontend/index.html'),
        app: resolve(process.cwd(), 'frontend/app/index.html')
      }
    }
  },
  server: {
    host: '127.0.0.1',
    port: 8788
  },
  preview: {
    host: '127.0.0.1',
    port: 8788
  }
});
