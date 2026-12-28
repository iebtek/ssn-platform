import { execFileSync, spawn } from "node:child_process";
import {
  mkdirSync,
  cpSync,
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
import { siapkanImageEdge } from "./image-edge.mjs";
import { jalankanMulaiCI } from "./mulai-ci.mjs";

const lane = portJalur();
const [cmd, ...args] = process.argv.slice(2);
function run(tool, argv, options = {}) {
  return execFileSync(tool, argv, { stdio: "inherit", ...options });
}
async function siapkanEdgeContoh(cli, dir, url) {
  siapkanImageEdge(cli, dir);
  const fungsi = join(dir, "supabase", "functions");
  cpSync("supabase/functions", fungsi, { recursive: true });
  run(process.execPath, [resolve("scripts/supabase/siapkan-fungsi.mjs"), fungsi]);
  const konfigurasi = join(dir, "edge-contoh");
  writeFileSync(konfigurasi, "NOTA_AI_MODE=contoh\nDOKUMEN_MODE=contoh\n");
  const runtime = spawn(cli, ["functions", "serve", "--env-file", konfigurasi], {
    cwd: dir, stdio: ["ignore", "ignore", "inherit"],
  });
  let galat;
  runtime.on("error", (error) => { galat = error; });
  try {
    const belumSiap = new Set(["nota-baca", "dokumen-sinkron", "periode-gaji"]);
    for (let i = 0; i < 180 && runtime.exitCode === null && !galat; i++) {
      await Promise.all([...belumSiap].map(async (nama) => {
        const respons = await fetch(url + "/functions/v1/" + nama, {
          method: "OPTIONS", signal: AbortSignal.timeout(1000),
        }).catch(() => null);
        if (respons?.ok && respons.headers.get("access-control-allow-methods") === "POST, OPTIONS") {
          belumSiap.delete(nama);
        }
      }));
      if (!belumSiap.size) return runtime;
      await new Promise((selesai) => setTimeout(selesai, 500));
    }
    throw galat ?? new Error("Edge Function lokal belum siap: " + [...belumSiap].join(", "));
  } catch (error) {
    runtime.kill();
    throw error;
  }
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
    const pakaiStorage = ["ssn-ck-jalur-ci", "ssn-ck-jalur-ci2"].includes(lane.id) || process.env.NOTA_AI_MODE === "contoh";
    const mulai = () => run(cli, [
        "start",
        "-x",
        pakaiStorage ? kecualikan : kecualikan + ",storage-api,postgres-meta",
      ], quiet);
    if (process.env.GITHUB_ACTIONS === "true") {
      jalankanMulaiCI(mulai, () => run(cli, ["stop", "--project-id", lane.id, "--no-backup"], quiet));
    } else mulai();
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
    const edge = cmd === "test" && process.env.NOTA_AI_MODE === "contoh"
      ? await siapkanEdgeContoh(cli, dir, env.NEXT_PUBLIC_SUPABASE_URL) : undefined;
    try {
      run("pnpm", [cmd === "test" ? "test:e2e" : "build", ...args], { env });
    } finally {
      edge?.kill();
    }
  } else throw new Error("Gunakan start, stop, status, seed, reset-jalur, test-db, build, preview, atau test.");
}
