import { spawnSync } from "node:child_process";

const specs = JSON.parse(process.env.PW_SPECS ?? "[]");
if (!Array.isArray(specs) || !specs.every((spec) => typeof spec === "string" && /^tests\/[^/]+\.spec\.ts$/.test(spec))) {
  throw new Error("PW_SPECS harus berisi daftar berkas tes Playwright.");
}

const result = spawnSync("pnpm", ["jalur", "test", ...specs, "--workers", "3", "--grep-invert", "alamat kosong"], {
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
