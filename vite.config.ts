import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // The manifest is public/manifest.webmanifest, and src/features/install/updates.ts registers the worker.
      manifest: false,
      injectRegister: false,
      registerType: "prompt",
      workbox: {
        // Every page, the camera scanner, the font and the icons, so everything opens without internet.
        globPatterns: ["**/*.{html,js,css,json,svg,png,woff2,webmanifest}"],
        globIgnores: ["screenshots/**"],
        navigateFallback: "/index.html",
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { port: 5173 },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
