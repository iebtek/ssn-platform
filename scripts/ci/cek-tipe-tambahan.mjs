import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const direktoriFungsi = "supabase/functions";

export function salinFungsi(tujuan) {
  const berkas = execFileSync("git", ["ls-files", "-z", "--", direktoriFungsi], {
    cwd: repo,
    encoding: "utf8",
  }).split("\0").filter((nama) => /(?:\.tsx?$|\.mjs$|\/deno\.json$)/.test(nama));
  for (const sumber of berkas) {
    const salinan = join(tujuan, relative(direktoriFungsi, sumber));
    mkdirSync(dirname(salinan), { recursive: true });
    copyFileSync(join(repo, sumber), salinan);
  }
  execFileSync(process.execPath, [join(repo, "scripts/supabase/siapkan-fungsi.mjs"), tujuan], { cwd: repo });
}

function cekTipe(config) {
  return spawnSync("pnpm", ["exec", "tsc", "-p", config, "--pretty", "false"], {
    cwd: repo,
    encoding: "utf8",
  });
}

export function cekFungsi(folder, audit = false) {
  const periode = join(folder, "periode-gaji");
  const { imports } = JSON.parse(readFileSync(join(periode, "deno.json"), "utf8"));
  const paths = Object.fromEntries(Object.entries(imports).map(([alias, sumber]) => [
    alias, [join(periode, sumber)],
  ]));
  const config = join(folder, "tsconfig.json");
  writeFileSync(config, JSON.stringify({
    extends: join(repo, "tsconfig.base.json"),
    compilerOptions: {
      lib: ["ES2024", "DOM", "DOM.Iterable"],
      types: ["node"],
      typeRoots: [join(repo, "node_modules/@types")],
      allowImportingTsExtensions: true,
      paths,
      ...(audit ? { allowJs: true, checkJs: true } : {}),
    },
    ...(audit ? { include: ["**/*.ts", "**/*.tsx", "**/*.mjs"] } : {
      // Tes Node yang memuat modul Edge tanpa memerlukan global Deno.
      files: [
        "dokumen-sinkron/google.test.ts",
        "logistik-retensi/retensi.test.ts",
        "periode-gaji/handler.test.ts",
      ],
    }),
  }));
  return cekTipe(config);
}

function laporkan(nama, jalankan) {
  const mulai = performance.now();
  const hasil = jalankan();
  if (hasil.error) throw hasil.error;
  process.stdout.write(hasil.stdout);
  process.stderr.write(hasil.stderr);
  console.log(nama + " · " + ((performance.now() - mulai) / 1_000).toFixed(2) + " dtk");
  if (hasil.status !== 0) process.exitCode = hasil.status ?? 1;
}

if (import.meta.main) {
  const mode = process.argv[2] ?? "node";
  if (!["node", "audit-playwright", "audit-edge-node"].includes(mode) || process.argv.length > 3) {
    throw new Error("Pilih mode node, audit-playwright, atau audit-edge-node.");
  }
  if (mode === "node" || mode === "audit-playwright") {
    const config = mode === "node" ? "tipe-runner" : "tipe-tes-playwright";
    laporkan(config, () => cekTipe(join(repo, "scripts/ci", "tsconfig." + config + ".json")));
  }
  if (mode === "node" || mode === "audit-edge-node") {
    const folder = mkdtempSync(join(tmpdir(), "ssn-p112-tipe-edge-"));
    try {
      salinFungsi(folder);
      if (mode === "audit-edge-node") {
        console.log("Audit diagnostik Edge dengan tipe Node dan Web. Global Deno memerlukan pemeriksa Deno.");
      }
      laporkan(mode === "node" ? "Tes Node untuk Edge" : "Audit Edge dengan tipe Node", () =>
        cekFungsi(folder, mode === "audit-edge-node"));
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }
}
