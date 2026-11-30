import { appendFileSync } from "node:fs";
import { availableParallelism, loadavg } from "node:os";
import type { FullConfig, Reporter, Suite } from "@playwright/test/reporter";
import { ringkasanFlaky } from "./playwright-ci.mjs";

export default class PlaywrightCIReporter implements Reporter {
  private suite?: Suite;

  onBegin(config: FullConfig, suite: Suite) {
    this.suite = suite;
    console.log(`Playwright CI memakai ${config.workers} worker (load 1 menit: ${loadavg()[0].toFixed(2)}, CPU: ${availableParallelism()}).`);
  }

  onEnd() {
    const catatan = ringkasanFlaky(this.suite?.allTests() ?? [], process.cwd());
    console.log(catatan);
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, catatan);
    }
  }
}
