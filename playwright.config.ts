import { defineConfig, devices } from "@playwright/test";

// Uses the installed Chrome, so no separate browser download is needed.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // More browsers than this at once makes slow computers miss the time limits.
  workers: 4,
  forbidOnly: !!process.env["CI"],
  reporter: "list",
  use: { baseURL: "http://localhost:5173", channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1360, height: 900 } } },
  ],
  webServer: { command: "npm run dev", url: "http://localhost:5173", reuseExistingServer: true },
});
