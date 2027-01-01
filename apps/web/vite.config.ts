/** Builds the web app and, in development, forwards API calls to the local server. */
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const WEB_PORT = 4300;

export default defineConfig({
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss()],
  build: {
    manifest: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // One file instead of dozens. Every page lists the files it needs, which adds up.
          groups: [{ name: 'start', tags: ['$initial'], test: /node_modules|packages/ }],
        },
      },
    },
  },
  server: {
    host: process.env.WEB_HOST ?? '127.0.0.1',
    port: Number(process.env.WEB_PORT ?? WEB_PORT),
    strictPort: true,
    proxy: { '/api': { target: process.env.API_URL ?? 'http://127.0.0.1:4310', ws: true } },
  },
});
