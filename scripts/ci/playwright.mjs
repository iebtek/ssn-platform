import { spawnSync } from "node:child_process";

const specs = JSON.parse(process.env.PW_SPECS ?? "[]");
if (!Array.isArray(specs) || !specs.every((spec) => typeof spec === "string" && /^tests\/[^/]+\.spec\.ts$/.test(spec))) {
  throw new Error("PW_SPECS harus berisi daftar berkas tes Playwright.");
}

const bagian = process.env.PW_CI_PART ?? "";
const profil = {
  "": [],
  chromium: ["--project=chromium-360", "--project=chromium-1280", "--add-reporter=blob"],
  webkit: ["--project=webkit-360", "--add-reporter=blob"],
};
if (!Object.hasOwn(profil, bagian)) {
  throw new Error("PW_CI_PART harus kosong, chromium, atau webkit.");
}
const hasil = spawnSync("pnpm", ["jalur", "test", ...specs, "--grep-invert", "alamat kosong", ...profil[bagian]], { stdio: "inherit" });
if (hasil.error) throw hasil.error;
process.exitCode = hasil.status ?? 1;
