import { spawnSync } from "node:child_process";

const specs = JSON.parse(process.env.PW_SPECS ?? "[]");
if (!Array.isArray(specs) || !specs.every((spec) => typeof spec === "string" && /^tests\/[^/]+\.spec\.ts$/.test(spec))) {
  throw new Error("PW_SPECS harus berisi daftar berkas tes Playwright.");
}

const hasil = spawnSync("pnpm", ["jalur", "test", ...specs, "--grep-invert", "alamat kosong"], { stdio: "inherit" });
if (hasil.error) throw hasil.error;
process.exitCode = hasil.status ?? 1;
