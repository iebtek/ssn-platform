import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "vitest";

test("fixture impor fase 1 dan cakupan minimal 90% baris parser", () => {
  execFileSync(process.execPath, ["--test", "--experimental-test-coverage",
    "--test-coverage-include=src/impor/index.ts", "--test-coverage-lines=90", "fixtures/impor/cek.mjs"],
  { cwd: fileURLToPath(new URL("../../", import.meta.url)), stdio: "inherit" });
}, 30_000);
