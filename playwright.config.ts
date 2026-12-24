import { defineConfig, devices } from "@playwright/test";

const port = 3200;

/**
 * End-to-end tests run against the production build with no AI keys, so the
 * assistant answers from the offline knowledge-search model and every run is
 * deterministic. Build first: `npm run build && npm run test:e2e`.
 *
 * Locally you can reuse an installed browser instead of downloading one,
 * e.g. `PW_CHANNEL=msedge` or `PW_CHANNEL=chrome`.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // Answers stream word by word, so allow more than the 5 s default on slow runners.
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    channel: process.env.PW_CHANNEL || undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      GOOGLE_GENERATIVE_AI_API_KEY: "",
      GROQ_API_KEY: "",
      OPENROUTER_API_KEY: "",
      AI_MODELS: "",
      RATE_LIMIT_PER_MINUTE: "1000",
    },
  },
});
