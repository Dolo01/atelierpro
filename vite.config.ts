import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16)) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.svg', 'apple-touch-icon.png', 'login-hero.jpg'],
      manifest: {
        name: 'Neka Atelier',
        short_name: 'Neka Atelier',
        description: 'Gestion des ateliers de couture : clients, mesures, devis, commandes et paiements.',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFFFFF',
        theme_color: '#1D4ED8',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        navigateFallback: '/index.html',
        importScripts: ['push-sw.js'],
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2}'],
        // Le module PDF (~700 Ko) n'est téléchargé que si l'on demande un PDF : pas au démarrage.
        globIgnores: ['**/avatars/homme.webp', '**/avatars/femme.webp', '**/jspdf*', '**/html2canvas*', '**/purify*', '**/index.es-*']
      }
    })
  ]
});
