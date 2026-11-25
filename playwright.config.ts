import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  timeout: 120_000,
  use: { baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  projects: [
    { name: "chromium-360", use: { viewport: { width: 360, height: 900 }, isMobile: true, hasTouch: true } },
    { name: "chromium-1280", use: { viewport: { width: 1280, height: 900 } } },
    ...(process.env.P0_WEBKIT ? [{
      name: "webkit-360",
      use: { browserName: "webkit" as const, viewport: { width: 360, height: 900 }, isMobile: true, hasTouch: true },
    }] : []),
  ],
  webServer: {
    reuseExistingServer: !process.env.CI,
    command: "pnpm preview",
    url: "http://127.0.0.1:4173/gaya/",
  },
});
