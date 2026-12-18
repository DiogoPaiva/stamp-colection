import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Em Docker, a API está noutro contentor e os ficheiros chegam por bind mount (sem eventos de inotify fiáveis).
const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000';
const usePolling = process.env.VITE_USE_POLLING === 'true';

export default defineConfig({
  plugins: [react()],
  preview: {
    host: '127.0.0.1',
    port: 8888,
    strictPort: true,
  },
  server: {
    host: '127.0.0.1',
    port: 8888,
    strictPort: true,
    watch: usePolling ? { usePolling: true, interval: 300 } : undefined,
    proxy: {
      '/api': apiProxyTarget,
    },
  },
});
