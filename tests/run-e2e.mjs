import { spawnSync } from "node:child_process";
import { sesiUji, storageUji } from "./local-auth.mjs";

const session = await sesiUji("qa-regresi", "manager", true);
const result = spawnSync("pnpm", ["exec", "playwright", "test", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, SSN_QA_STORAGE: JSON.stringify(storageUji(session)) },
});
process.exitCode = result.status ?? 1;
