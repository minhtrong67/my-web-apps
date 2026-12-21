import { defineConfig } from 'vite';
import solid from '@solidjs/vite-plugin';
import tailwind from '@tailwindcss/vite';

// Canonical URL: VITE_SITE_URL, else the Vercel production domain, else the default production URL.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = (process.env.VITE_SITE_URL || (vercel ? `https://${vercel}` : 'https://portfolio-minhtrong67.vercel.app/')).replace(/\/*$/, '/');

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [solid({ start: true, diagnostics: true }), tailwind()],
  define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(site) },
  server: { port: 3000 },
  build: { target: 'esnext', assetsInlineLimit: 0 },
});
