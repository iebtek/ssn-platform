import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { JEDA_COBA_ULANG_MS } from "./image-edge.mjs";

// Layanan yang dipakai pnpm jalur start dan test-db di CI (selain edge-runtime).
export const LAYANAN_CI = [
  "supabase/postgres",
  "supabase/gotrue",
  "postgrest/postgrest",
  "supabase/storage-api",
  "supabase/postgres-meta",
];

// Tidak dilaporkan oleh supabase services --output-format json; versi mengikuti CLI 3.4.0.
export const IMAGE_TAMBAHAN_CLI = [
  { repo: "library/kong", tag: "2.8.1" },
  { repo: "supabase/pg_prove", tag: "3.36" },
];

function tungguMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export function kandidatImage(repo, tag) {
  const nama = repo.split("/").at(-1) + ":" + tag;
  return [...new Set([
    "ghcr.io/supabase/" + nama,
    "public.ecr.aws/supabase/" + nama,
    repo + ":" + tag,
  ])];
}

export function daftarImageSupabase(cli, dir, jalan = execFileSync) {
  const { services } = JSON.parse(jalan(cli, ["services", "--output-format", "json"], {
    cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }));
  const hasil = LAYANAN_CI.map((repo) => {
    const tag = services.find(({ name }) => name === repo)?.local;
    if (!tag) throw new Error("Versi image lokal tidak ditemukan untuk " + repo + ".");
    return { repo, tag };
  });
  return [...hasil, ...IMAGE_TAMBAHAN_CLI];
}

export function kunciCacheSupabase(daftar) {
  const teks = daftar.map(({ repo, tag }) => repo + ":" + tag).join("\n");
  return createHash("sha256").update(teks).digest("hex").slice(0, 16);
}

function siapkanSatuImage(item, jalan, tunggu) {
  const kandidat = kandidatImage(item.repo, item.tag);
  for (const image of kandidat) {
    try {
      jalan("docker", ["image", "inspect", image], { stdio: "ignore" });
      return image;
    } catch {
      // Image dengan nama registry ini belum tersedia secara lokal.
    }
  }

  let galatTerakhir;
  for (let i = 0; i <= JEDA_COBA_ULANG_MS.length; i++) {
    for (const image of kandidat) {
      try {
        // Arahkan stdout docker pull ke stderr agar stdout hanya memuat daftar ref untuk docker save.
        jalan("docker", ["pull", image], { stdio: ["ignore", 2, 2], timeout: 90_000 });
        return image;
      } catch (galat) {
        galatTerakhir = galat;
        process.stderr.write(`Unduhan ${image} gagal (putaran ${i + 1}/${JEDA_COBA_ULANG_MS.length + 1}).\n`);
      }
    }
    const jeda = JEDA_COBA_ULANG_MS[i];
    if (jeda !== undefined) {
      process.stderr.write(`Mencoba ulang unduhan ${item.repo}:${item.tag} dalam ${jeda / 1000} detik.\n`);
      tunggu(jeda);
    }
  }
  throw galatTerakhir;
}

export function siapkanImageSupabase(cli, dir, jalan = execFileSync, tunggu = tungguMs) {
  const daftar = daftarImageSupabase(cli, dir, jalan);
  return daftar.map((item) => siapkanSatuImage(item, jalan, tunggu));
}
