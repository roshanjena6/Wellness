import { defineConfig, devices } from "@playwright/test";

// Uses the installed Chrome, so no separate browser download is needed.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // More browsers than this at once makes slow computers miss the time limits.
  workers: 4,
  forbidOnly: !!process.env["CI"],
  reporter: "list",
  use: { baseURL: "http://localhost:5174", channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1360, height: 900 } } },
  ],
  // Builds twice, afresh each time, so an old build is never tested: dist, which production.spec.ts serves itself,
  // and dist-e2e, which keeps the development-only pages for every other test. They don't use the dev server,
  // because Chrome runs out of resources after about 50 pages of its hundreds of small files.
  webServer: {
    command:
      "npm run build && npx vite build --mode e2e --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 5174 --strictPort",
    url: "http://localhost:5174",
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
