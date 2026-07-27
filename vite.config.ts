import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/** Cloudflare Pages SPA fallback without _redirects (avoids infinite-loop rule). */
function cloudflareSpaFallback() {
  return {
    name: 'cloudflare-spa-fallback',
    closeBundle() {
      const index = resolve(__dirname, 'dist/index.html');
      const notFound = resolve(__dirname, 'dist/404.html');
      if (existsSync(index)) copyFileSync(index, notFound);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    cloudflareSpaFallback(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: '梦笺',
        short_name: '梦笺',
        description: 'Dreamline · 记梦如笺，串梦成线',
        theme_color: '#0c1219',
        background_color: '#0c1219',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        lang: 'zh-CN',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
    }),
  ],
});
