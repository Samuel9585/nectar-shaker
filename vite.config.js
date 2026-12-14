import { defineConfig } from 'vite';

// GitHub Pages 项目站地址：https://<user>.github.io/nectar-shaker/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/nectar-shaker/' : '/',
  server: {
    host: true,
    port: 5173,
    open: true,
  },
  build: {
    outDir: 'dist',
  },
}));
