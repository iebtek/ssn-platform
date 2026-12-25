import assert from "node:assert/strict";
import { test } from "node:test";
import { JEDA_COBA_ULANG_MS } from "./image-edge.mjs";
import {
  IMAGE_TAMBAHAN_CLI,
  LAYANAN_CI,
  daftarImageSupabase,
  kandidatImage,
  kunciCacheSupabase,
  siapkanImageSupabase,
} from "./image-supabase.mjs";

const layananLengkap = JSON.stringify({
  services: [
    { name: "supabase/postgres", local: "17.12.0.002" },
    { name: "supabase/gotrue", local: "v2.198.0" },
    { name: "postgrest/postgrest", local: "v16.6" },
    { name: "supabase/storage-api", local: "v1.98.8" },
    { name: "supabase/postgres-meta", local: "v1.0.0" },
  ],
});

test("daftarImageSupabase menggabungkan versi CLI dan image tambahan tanpa duplikat", () => {
  const daftar = daftarImageSupabase("supabase", "/tmp/uji", () => layananLengkap);
  assert.equal(daftar.length, LAYANAN_CI.length + IMAGE_TAMBAHAN_CLI.length);
  assert.deepEqual(daftar.at(-2), { repo: "library/kong", tag: "2.8.1" });
  assert.deepEqual(daftar.at(-1), { repo: "supabase/pg_prove", tag: "3.36" });
});

test("daftarImageSupabase gagal bila layanan wajib hilang", () => {
  assert.throws(
    () => daftarImageSupabase("supabase", "/tmp/uji", () => JSON.stringify({ services: [] })),
    /supabase\/postgres/,
  );
});

test("kandidatImage mendahulukan ghcr.io lalu public.ecr.aws lalu nama asli", () => {
  assert.deepEqual(kandidatImage("library/kong", "2.8.1"), [
    "ghcr.io/supabase/kong:2.8.1",
    "public.ecr.aws/supabase/kong:2.8.1",
    "library/kong:2.8.1",
  ]);
  assert.deepEqual(kandidatImage("supabase/gotrue", "v2.198.0"), [
    "ghcr.io/supabase/gotrue:v2.198.0",
    "public.ecr.aws/supabase/gotrue:v2.198.0",
    "supabase/gotrue:v2.198.0",
  ]);
});

test("siapkanImageSupabase melewati pull bila image sudah ada lokal", () => {
  const pull = [];
  const hasil = siapkanImageSupabase("supabase", "/tmp/uji", (tool, args) => {
    if (tool === "supabase") return layananLengkap;
    if (args[0] === "pull") pull.push(args[1]);
    if (args[0] === "image" && args[2].startsWith("public.ecr.aws/")) return;
    throw new Error("belum ada");
  }, () => assert.fail("tidak boleh menunggu"));
  assert.deepEqual(pull, []);
  assert.equal(hasil.length, LAYANAN_CI.length + IMAGE_TAMBAHAN_CLI.length);
  assert.equal(hasil[0], "public.ecr.aws/supabase/postgres:17.12.0.002");
});

test("siapkanImageSupabase berpindah registry dan menunggu jeda bertambah saat gagal", () => {
  const panggilanPull = [];
  const jeda = [];
  const hasil = siapkanImageSupabase("supabase", "/tmp/uji", (tool, args) => {
    if (tool === "supabase") return layananLengkap;
    if (args[0] === "image") throw new Error("belum ada");
    panggilanPull.push(args[1]);
    if (args[1] === "public.ecr.aws/supabase/postgres:17.12.0.002" && panggilanPull.length >= 5) return;
    if (args[1].startsWith("ghcr.io/") && args[1] !== "ghcr.io/supabase/postgres:17.12.0.002") return;
    throw new Error("toomanyrequests");
  }, (ms) => jeda.push(ms));
  assert.deepEqual(jeda, JEDA_COBA_ULANG_MS.slice(0, 1));
  assert.equal(hasil[0], "public.ecr.aws/supabase/postgres:17.12.0.002");
  assert.equal(hasil[1], "ghcr.io/supabase/gotrue:v2.198.0");
  assert.deepEqual(panggilanPull.slice(0, 5), [
    "ghcr.io/supabase/postgres:17.12.0.002",
    "public.ecr.aws/supabase/postgres:17.12.0.002",
    "supabase/postgres:17.12.0.002",
    "ghcr.io/supabase/postgres:17.12.0.002",
    "public.ecr.aws/supabase/postgres:17.12.0.002",
  ]);
});

test("siapkanImageSupabase melempar error setelah seluruh percobaan gagal", () => {
  const galat = new Error("gagal unduh");
  const jeda = [];
  assert.throws(() => siapkanImageSupabase("supabase", "/tmp/uji", (tool, args) => {
    if (tool === "supabase") return layananLengkap;
    throw galat;
  }, (ms) => jeda.push(ms)), galat);
  assert.deepEqual(jeda, JEDA_COBA_ULANG_MS);
});

test("kunciCacheSupabase stabil dan berubah saat versi berubah", () => {
  const a = daftarImageSupabase("supabase", "/tmp/uji", () => layananLengkap);
  const b = a.map((item, i) => (i === 0 ? { ...item, tag: "17.12.0.003" } : item));
  assert.equal(kunciCacheSupabase(a), kunciCacheSupabase([...a]));
  assert.notEqual(kunciCacheSupabase(a), kunciCacheSupabase(b));
});
