import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // injectManifest (a custom src/sw.js, see there) instead of the
      // default generateSW — needed so the service worker can also handle
      // push/notificationclick events, not just precaching/offline.
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.js",
      injectRegister: "auto",
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "favicon-32x32.png", "favicon-16x16.png", "apple-touch-icon.png"],
      injectManifest: {
        // Saved on the phone at the first visit, so the site opens at once
        // after that, even on a bad network. The PDF maker and the map are big
        // and few people need them, so they're only fetched when used.
        globPatterns: ["**/*.{js,css,html,woff2}"],
        globIgnores: ["**/receipt-*", "**/html2canvas*", "**/purify*", "**/index.es-*", "**/AdminMap-*"],
      },
      manifest: {
        name: "Lumine",
        short_name: "Lumine",
        description: "Order Lumine yoghurt by the pack, pay online and follow your delivery.",
        theme_color: "#0A2357",
        background_color: "#F4F8FD",
        display: "standalone",
        start_url: "/",
        // Long-press the icon on Android to jump straight to these.
        shortcuts: [
          { name: "Shop yoghurt", short_name: "Shop", url: "/catalog" },
          { name: "Your cart", short_name: "Cart", url: "/cart" },
        ],
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
  server: { port: 5173 },
});
