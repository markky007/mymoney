import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  projects: [
    { name: "main", testIgnore: /mobile-flow\.spec/ },
    { name: "mobile-flow", testMatch: /mobile-flow\.spec/, dependencies: ["main"] },
  ],
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    actionTimeout: 10_000,
  },
  webServer: {
    command: "node scripts/serve-e2e.mjs",
    url: "http://127.0.0.1:3100/__test/ready",
    reuseExistingServer: false,
  },
});
