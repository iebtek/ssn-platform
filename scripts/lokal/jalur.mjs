import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
  readdirSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { portJalur } from "./port.mjs";

const lane = portJalur();
const [cmd, ...args] = process.argv.slice(2);
function run(tool, argv, options = {}) {
  return execFileSync(tool, argv, { stdio: "inherit", ...options });
}
if (cmd === "preview" || cmd === "serve-test") {
  const port = cmd === "preview" ? lane.preview : lane.tes;
  run("pnpm", [
    "exec",
    "serve",
    process.env.SSN_QA_OUT || "apps/web/out",
    "--listen",
    "tcp://127.0.0.1:" + port,
    "--no-clipboard",
  ]);
} else {
  if (!lane.id) throw new Error("Pilih SSN_JALUR sebelum menjalankan perintah ini.");
  const dir = mkdtempSync(join(tmpdir(), lane.id + "-"));
  process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
  const cfg = join(dir, "supabase");
  mkdirSync(join(cfg, "migrations"), { recursive: true });
  const config = readFileSync("supabase/config.jsonc", "utf8")
    .replace('"ssn-platform-local"', JSON.stringify(lane.id))
    .replace(/\b5432\d\b/g, (p) => String(lane.api + Number(p) - 54321))
    .replaceAll(":4173", ":" + lane.preview)
    .replaceAll(":4174", ":" + lane.tes)
    .replaceAll(":3000", ":" + lane.preview)
    .replaceAll(":4175", ":" + lane.preview);
  writeFileSync(join(cfg, "config.jsonc"), config);
  for (const file of readdirSync("supabase/migrations"))
    copyFileSync(join("supabase/migrations", file), join(cfg, "migrations", file));
  const cli = resolve("node_modules/.bin/supabase");
  const quiet = { cwd: dir, stdio: ["ignore", "ignore", "inherit"] };
  if (cmd === "start") {
    const kecualikan = "studio,edge-runtime,imgproxy,realtime,logflare,vector,mailpit";
    run(
      cli,
      [
        "start",
        "-x",
        ["ssn-ck-jalur-ci", "ssn-ck-jalur-ci2"].includes(lane.id) ? kecualikan : kecualikan + ",storage-api,postgres-meta",
      ],
      quiet,
    );
  } else if (cmd === "stop") {
    run(cli, ["stop", "--project-id", lane.id], quiet);
  } else if (cmd === "test-db") {
    run(cli, ["test", "db", "--local", resolve("supabase/tests")], { cwd: dir });
  } else if (cmd === "status") {
    run(cli, ["status", "-o", "json"], quiet);
  } else if (cmd === "seed" || cmd === "reset-jalur") {
    if (cmd === "reset-jalur") run(cli, ["db", "reset", "--local"], quiet);
    run(
      "docker",
      ["exec", "-i", "supabase_db_" + lane.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"],
      {
        input: readFileSync("supabase/seed-p3a.sql"),
        stdio: ["pipe", "inherit", "inherit"],
      },
    );
  } else if (cmd === "build" || cmd === "test") {
    const meta = JSON.parse(
      run(cli, ["status", "-o", "json"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }),
    );
    const env = {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:" + lane.api,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: meta.PUBLISHABLE_KEY ?? meta.ANON_KEY,
    };
    run("pnpm", [cmd === "test" ? "test:e2e" : "build", ...args], { env });
  } else throw new Error("Gunakan start, stop, status, seed, reset-jalur, test-db, build, preview, atau test.");
}
