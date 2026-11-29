import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { portJalur } from "../lokal/port.mjs";

const jalur = portJalur();
if (jalur.id !== "ssn-ck-jalur-3") throw Error("Gunakan SSN_JALUR=3.");
const [perintah, ...argumen] = process.argv.slice(2);
if (!["siapkan", "ukur"].includes(perintah)) throw Error("Gunakan siapkan atau ukur.");
const workdir = mkdtempSync(join(tmpdir(), "p9h-jalur-3-"));
const supabase = resolve("node_modules/.bin/supabase");
const api = "http://127.0.0.1:" + jalur.api;
function cli(args, keluaran = "inherit") {
  return execFileSync(supabase, args, { cwd: workdir, encoding: "utf8", stdio: ["ignore", keluaran, "inherit"] });
}

try {
  const folder = join(workdir, "supabase");
  mkdirSync(folder);
  cpSync("supabase/migrations", join(folder, "migrations"), { recursive: true });
  const config = readFileSync("supabase/config.jsonc", "utf8")
    .replace('"ssn-platform-local"', JSON.stringify(jalur.id))
    .replace(/\b5432\d\b/g, (port) => String(jalur.api + Number(port) - 54321))
    .replaceAll(":4173", ":" + jalur.preview)
    .replaceAll(":4174", ":" + jalur.tes)
    .replaceAll(":3000", ":" + jalur.preview)
    .replaceAll(":4175", ":" + jalur.preview);
  writeFileSync(join(folder, "config.jsonc"), config);

  if (perintah === "siapkan") {
    // Storage dipakai saat mengukur simpan Stok Terbuang dengan foto.
    cli(["start", "-x", "studio,edge-runtime,imgproxy,realtime,logflare,vector,mailpit"], "ignore");
    cli(["db", "reset", "--local", "--no-seed"], "ignore");
    execFileSync("pnpm", ["jalur", "build"], { stdio: "inherit" });
  } else {
    const meta = JSON.parse(cli(["status", "-o", "json"], "pipe"));
    if (meta.API_URL !== api) throw Error("Status Supabase harus menunjuk API jalur 3.");
    execFileSync(process.execPath, ["scripts/ukur/menu-p9h.mjs", ...argumen], {
      stdio: "inherit", env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: api,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: meta.PUBLISHABLE_KEY ?? meta.ANON_KEY,
      },
    });
  }
} finally {
  rmSync(workdir, { recursive: true, force: true });
}
