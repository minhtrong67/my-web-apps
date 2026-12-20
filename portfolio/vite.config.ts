import { defineConfig } from 'vite';
import solid from '@solidjs/vite-plugin';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [solid({ start: true, diagnostics: true }), tailwind()],
  server: { port: 3000 },
  build: { target: 'esnext', assetsInlineLimit: 0 },
});
