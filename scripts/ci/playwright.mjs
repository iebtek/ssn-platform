import { spawnSync } from "node:child_process";
import { argumenBagianBrowser } from "./playwright-ci.mjs";

const specs = JSON.parse(process.env.PW_SPECS ?? "[]");
if (!Array.isArray(specs) || !specs.every((spec) => typeof spec === "string" && /^tests\/[^/]+\.spec\.ts$/.test(spec))) {
  throw new Error("PW_SPECS harus berisi daftar berkas tes Playwright.");
}

const bagian = process.env.PW_CI_PART ?? "";
const shard = process.env.PW_CI_SHARD ?? "";
const laptopCI = process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_OS === "macOS";
const argumen = argumenBagianBrowser(bagian, shard, laptopCI);
const hasil = spawnSync("pnpm", ["jalur", "test", ...specs, "--grep-invert", "alamat kosong", ...argumen], { stdio: "inherit" });
if (hasil.error) throw hasil.error;
process.exitCode = hasil.status ?? 1;
