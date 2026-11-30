import { availableParallelism, loadavg } from "node:os";
import { defineConfig } from "@playwright/test";

import { diCI, jumlahWorker } from "./scripts/ci/playwright-ci.mjs";
import { portJalur } from "./scripts/lokal/port.mjs";

const hanyaLaptop = "**/ck-tema-gelap.spec.ts";
const matriksCK = "**/akses-peran-ck.spec.ts";
const testAddress = "127.0.0.1:" + portJalur().tes;

const ci = diCI();

export default defineConfig({
  testDir: "./tests",
  outputDir: process.env.SSN_JALUR ? "test-results/jalur-" + process.env.SSN_JALUR : "test-results",
  fullyParallel: true,
  workers: ci ? jumlahWorker(loadavg()[0], availableParallelism()) : process.env.SSN_JALUR ? 1 : 3,
  retries: ci ? 1 : 0,
  reporter: ci ? [["dot"], ["./scripts/ci/playwright-ci-reporter.ts"]] : undefined,
  timeout: 120_000,
  use: {
    reducedMotion: "reduce",
    baseURL: `http://${testAddress}`,
    trace: "off",
    storageState: process.env.SSN_QA_STORAGE ? JSON.parse(process.env.SSN_QA_STORAGE) : undefined,
  },
  projects: [
    { name: "chromium-360", testIgnore: hanyaLaptop, use: { viewport: { width: 360, height: 900 }, isMobile: true, hasTouch: true } },
    { name: "chromium-1280", testIgnore: matriksCK, use: { viewport: { width: 1280, height: 900 } } },
    {
      name: "webkit-360",
      testIgnore: [hanyaLaptop, matriksCK],
      use: { browserName: "webkit", viewport: { width: 360, height: 900 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    reuseExistingServer: false,
    command: "node scripts/lokal/jalur.mjs serve-test",
    url: `http://${testAddress}/gaya/`,
  },
});
