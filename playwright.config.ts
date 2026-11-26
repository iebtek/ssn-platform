import { defineConfig } from "@playwright/test";

const testAddress = "127.0.0.1:4174";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 3,
  timeout: 120_000,
  use: {
    reducedMotion: "reduce",
    baseURL: `http://${testAddress}`,
    trace: "off",
    storageState: process.env.SSN_QA_STORAGE ? JSON.parse(process.env.SSN_QA_STORAGE) : undefined,
  },
  projects: [
    { name: "chromium-360", use: { viewport: { width: 360, height: 900 }, isMobile: true, hasTouch: true } },
    { name: "chromium-1280", use: { viewport: { width: 1280, height: 900 } } },
    {
      name: "webkit-360",
      use: { browserName: "webkit", viewport: { width: 360, height: 900 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    reuseExistingServer: false,
    command: `pnpm exec serve apps/web/out --listen tcp://${testAddress} --no-clipboard`,
    url: `http://${testAddress}/gaya/`,
  },
});
