import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["vite.svg", "pwa-192x192.png", "pwa-512x512.png"],
      manifest: {
        name: "1derland Cafe POS",
        short_name: "1derland",
        description: "ระบบจัดการคาเฟ่สำหรับเด็ก 1derland Cafe",
        theme_color: "#ff6b9d",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
        shortcuts: [
          {
            name: "Play Area",
            short_name: "Play Area",
            description: "จัดการพื้นที่เล่น",
            url: "/play-area",
            icons: [{ src: "pwa-192x192.png", sizes: "192x192" }]
          },
          {
            name: "POS",
            short_name: "POS",
            description: "ระบบขายสินค้า",
            url: "/pos",
            icons: [{ src: "pwa-192x192.png", sizes: "192x192" }]
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg}"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: {
        enabled: true,
        type: "classic",
      },
    }),
  ],
  server: {
    host: "0.0.0.0",
    port: 5174,
    strictPort: false,
    hmr: {
      overlay: true,
    },
    watch: {
      usePolling: false,
    },
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        ws: true,
      },
    },
  },
  clearScreen: false,
  build: {
    chunkSizeWarningLimit: 2000,
  },
});
