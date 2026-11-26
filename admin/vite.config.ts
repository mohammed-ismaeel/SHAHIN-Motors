/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  preview: {
    port: 3002,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/scheduler/') ||
              id.includes('\\react\\') ||
              id.includes('\\react-dom\\') ||
              id.includes('\\scheduler\\')
            ) {
              return 'vendor-react';
            }
            if (
              id.includes('/react-router/') ||
              id.includes('/react-router-dom/') ||
              id.includes('/@remix-run/router/') ||
              id.includes('\\react-router\\') ||
              id.includes('\\react-router-dom\\') ||
              id.includes('\\@remix-run\\router\\')
            ) {
              return 'vendor-router';
            }
            if (
              id.includes('/@tanstack/react-query/') ||
              id.includes('\\@tanstack\\react-query\\')
            ) {
              return 'vendor-query';
            }
            if (
              id.includes('/axios/') ||
              id.includes('\\axios\\')
            ) {
              return 'vendor-axios';
            }
            if (
              id.includes('/react-hook-form/') ||
              id.includes('/@hookform/resolvers/') ||
              id.includes('/zod/') ||
              id.includes('\\react-hook-form\\') ||
              id.includes('\\@hookform\\resolvers\\') ||
              id.includes('\\zod\\')
            ) {
              return 'vendor-forms';
            }
            if (
              id.includes('/lucide-react/') ||
              id.includes('\\lucide-react\\')
            ) {
              return 'vendor-icons';
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
