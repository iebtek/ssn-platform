import { appendFileSync } from "node:fs";
import { availableParallelism, loadavg } from "node:os";
import { relative } from "node:path";
import type { FullConfig, Reporter, Suite, TestCase, TestResult } from "@playwright/test/reporter";
import { ringkasanDurasi, ringkasanFlaky, ringkasanProfil } from "./playwright-ci.mjs";

export default class PlaywrightCIReporter implements Reporter {
  private suite?: Suite;

  onBegin(config: FullConfig, suite: Suite) {
    this.suite = suite;
    console.log(`Playwright CI memakai ${config.workers} worker (load 1 menit: ${loadavg()[0].toFixed(2)}, CPU: ${availableParallelism()}).`);
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const webkitHosted = process.env.PW_CI_PART === "webkit";
    const lambatLaptop = process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_OS === "macOS"
      && (result.duration >= 30_000 || result.status === "timedOut");
    if (!webkitHosted && !lambatLaptop) return;
    const lokasi = relative(process.cwd(), test.location.file);
    const judul = test.titlePath().slice(3).join(" › ");
    console.log(
      `${webkitHosted ? "WebKit" : test.parent.project()?.name} ${result.status} ${result.duration} ms (percobaan ${result.retry + 1}) · ${lokasi}:${test.location.line} · ${judul}`,
    );
  }

  onEnd() {
    const tes = this.suite?.allTests() ?? [];
    const grup = process.env.PW_LAPORAN === "alamat-kosong" ? "Alamat aplikasi lama kosong" : "Suite utama";
    const catatan = `## Playwright — ${grup}\n\n` +
      ringkasanProfil(tes) + ringkasanDurasi(tes, process.cwd()) + ringkasanFlaky(tes, process.cwd());
    console.log(catatan);
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, catatan);
    }
  }
}
