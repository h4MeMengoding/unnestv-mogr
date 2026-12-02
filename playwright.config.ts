import { defineConfig } from "@playwright/test";

/** Separate database for e2e runs; a manually started server must use the same DATABASE_PATH. */
export const E2E_DB = "data/e2e.db";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 240_000,
  workers: 1,
  expect: { timeout: 15_000 },
  use: { actionTimeout: 15_000, baseURL: "http://localhost:3200", acceptDownloads: true, browserName: "chromium" },
  webServer: { command: "npm run build && npx next start -p 3200", url: "http://localhost:3200", timeout: 300_000, reuseExistingServer: true, env: { DATABASE_PATH: E2E_DB } },
});
