import { execFileSync } from "node:child_process";
import { it, expect } from "vitest";
import { kasusP9a3 } from "./penjualan-kasus.mjs";

kasusP9a3(it, (aktual, harapan) => expect(aktual).toEqual(harapan));

it("cakupan aturan Penjualan dan Rencana minimal 90% per berkas", () => {
  const laporan = execFileSync(process.execPath, ["--test", "--experimental-test-coverage",
    "--test-coverage-include=src/penjualan.ts", "--test-coverage-include=src/produksi/rencana.ts",
    "--test-coverage-lines=90", "src/penjualan-coverage.mjs"], { encoding: "utf8", timeout: 60_000 });
  for (const file of ["penjualan", "rencana"]) {
    const angka = laporan.match(new RegExp(file + "\\.ts\\s*\\|\\s*([\\d.]+)"))?.[1];
    expect(Number(angka), file).toBeGreaterThanOrEqual(90);
  }
}, 65_000);
