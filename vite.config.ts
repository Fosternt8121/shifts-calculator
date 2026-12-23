import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Смены — калькулятор дохода',
        short_name: 'Смены',
        description:
          'Красивый калькулятор смен: 700 ₽ за выход + 5% с выручки, сводка за месяц, аналитика и прогноз дохода',
        lang: 'ru',
        dir: 'ltr',
        theme_color: '#7c3aed',
        background_color: '#140d26',
        display: 'standalone',
        orientation: 'portrait-primary',
        categories: ['finance', 'productivity', 'utilities'],
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
  server: { host: true, port: 5174 },
  preview: { host: true, port: 4173 },
});
