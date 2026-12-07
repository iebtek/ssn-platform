import { spawnSync } from "node:child_process";

const specs = JSON.parse(process.env.PW_SPECS ?? "[]");
if (!Array.isArray(specs) || !specs.every((spec) => typeof spec === "string" && /^tests\/[^/]+\.spec\.ts$/.test(spec))) {
  throw new Error("PW_SPECS harus berisi daftar berkas tes Playwright.");
}

const bagian = process.env.PW_CI_PART ?? "";
const profil = {
  "": [],
  "chromium-360": ["--project=chromium-360", "--add-reporter=blob"],
  "chromium-1280": ["--project=chromium-1280", "--add-reporter=blob"],
  webkit: ["--project=webkit-360", "--add-reporter=blob"],
};
if (!Object.hasOwn(profil, bagian)) {
  throw new Error("PW_CI_PART harus kosong, chromium-360, chromium-1280, atau webkit.");
}
const shard = process.env.PW_CI_SHARD ?? "";
if (bagian === "webkit" ? !/^[1-3]\/3$/.test(shard) : shard !== "") {
  throw new Error("PW_CI_SHARD wajib 1/3, 2/3, atau 3/3 khusus untuk WebKit hosted.");
}
const argumenShard = shard ? ["--shard", shard, "--global-timeout", "1080000"] : [];
const laptopCI = bagian === "" && process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_OS === "macOS";
const batasLaptop = laptopCI ? ["--global-timeout", "2700000"] : [];
const hasil = spawnSync("pnpm", ["jalur", "test", ...specs, "--grep-invert", "alamat kosong", ...profil[bagian], ...argumenShard, ...batasLaptop], { stdio: "inherit" });
if (hasil.error) throw hasil.error;
process.exitCode = hasil.status ?? 1;
