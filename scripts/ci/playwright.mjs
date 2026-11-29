import { spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bacaJson, idTesLulus, tesCrash } from "./browser-crash.mjs";

const specs = JSON.parse(process.env.PW_SPECS ?? "[]");
if (!Array.isArray(specs) || !specs.every((spec) => typeof spec === "string" && /^tests\/[^/]+\.spec\.ts$/.test(spec))) {
  throw new Error("PW_SPECS harus berisi daftar berkas tes Playwright.");
}

const argumen = ["jalur", "test", ...specs, "--workers", "3", "--grep-invert", "alamat kosong"];
function jalankan(tambahan = [], env = process.env) {
  const hasil = spawnSync("pnpm", [...argumen, ...tambahan], { stdio: "inherit", env });
  if (hasil.error) throw hasil.error;
  return hasil.status ?? 1;
}

function jalankanCI() {
  const direktori = mkdtempSync(join(tmpdir(), "ssn-playwright-"));
  const terakhir = join(direktori, "last-run.json");
  const laporan = join(direktori, "laporan.json");
  const laporanUlang = join(direktori, "ulang.json");
  const env = { ...process.env, PLAYWRIGHT_LAST_RUN_OUTPUT_FILE: terakhir };
  const baca = (berkas) => bacaJson(() => readFileSync(berkas, "utf8"));
  try {
    const reporter = ["--add-reporter", "./scripts/ci/playwright-json-reporter.mjs"];
    const awal = jalankan(reporter, { ...env, SSN_PW_REPORT: laporan });
    if (awal !== 1) return awal;

    const gagal = tesCrash(baca(laporan), baca(terakhir));
    if (!gagal.length) return awal;

    console.log(`Mengulang ${gagal.length} tes karena crash browser.`);
    const ulang = jalankan([...reporter, "--last-failed"], { ...env, SSN_PW_REPORT: laporanUlang });
    const lulus = idTesLulus(baca(laporanUlang));
    const pulih = gagal.filter(({ id }) => lulus.has(id));
    if (pulih.length) {
      const baris = pulih.map(({ proyek, nama, pesan }) => `- [${proyek}] ${nama} — ${pesan}`);
      const catatan = ["## Diulang karena crash browser", "", ...baris].join("\n") + "\n";
      console.log(catatan);
      if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, catatan);
    }
    if (ulang === 0 && pulih.length !== gagal.length) {
      console.error("Laporan ulangan tidak membuktikan semua tes yang crash telah lulus.");
      return awal;
    }
    return ulang;
  } finally {
    rmSync(direktori, { recursive: true, force: true });
  }
}

process.exitCode = process.env.CI === "true" || process.env.GITHUB_ACTIONS === "true" ? jalankanCI() : jalankan();
