import assert from "node:assert/strict";
import { test } from "node:test";
import { JEDA_COBA_ULANG_MS, siapkanImageEdge } from "./image-edge.mjs";

const versi = "v1.79.5";
const image = "public.ecr.aws/supabase/edge-runtime:" + versi;
const layanan = JSON.stringify({ services: [{ name: "supabase/edge-runtime", local: versi }] });
const versiCli = ["supabase", ["services", "--output-format", "json"]];
const periksa = ["docker", ["image", "inspect", image]];
const unduh = ["docker", ["pull", image]];

test("memakai image Edge yang sudah ada untuk versi CLI", () => {
  const panggilan = [];
  const jeda = [];
  siapkanImageEdge("supabase", "/tmp/jalur-uji", (tool, args, opsi) => {
    panggilan.push([tool, args]);
    if (tool !== "supabase") return;
    assert.equal(opsi.cwd, "/tmp/jalur-uji");
    return layanan;
  }, (ms) => jeda.push(ms));
  assert.deepEqual(panggilan, [versiCli, periksa]);
  assert.deepEqual(jeda, []);
});

test("mencoba ulang dengan jeda bertambah saat kena batas lalu berhasil", () => {
  const panggilan = [];
  const jeda = [];
  let jumlahUnduh = 0;
  siapkanImageEdge("supabase", "/tmp/jalur-uji", (tool, args, opsi) => {
    panggilan.push([tool, args]);
    if (tool === "supabase") return layanan;
    if (args[0] === "image") throw new Error("Image belum ada");
    assert.equal(opsi.timeout, 180_000);
    if (++jumlahUnduh < 3) throw new Error("toomanyrequests: Data limit exceeded");
  }, (ms) => jeda.push(ms));
  assert.deepEqual(panggilan, [versiCli, periksa, unduh, unduh, unduh]);
  assert.deepEqual(jeda, JEDA_COBA_ULANG_MS.slice(0, 2));
});

test("tetap gagal sesudah batas coba ulang dengan jeda bertambah", () => {
  const galat = new Error("Unduhan gagal");
  const jeda = [];
  let jumlahUnduh = 0;
  assert.throws(() => siapkanImageEdge("supabase", "/tmp/jalur-uji", (tool, args) => {
    if (tool === "supabase") return layanan;
    if (args[0] === "pull") jumlahUnduh++;
    throw galat;
  }, (ms) => jeda.push(ms)), galat);
  assert.equal(jumlahUnduh, JEDA_COBA_ULANG_MS.length + 1);
  assert.deepEqual(jeda, JEDA_COBA_ULANG_MS);
});

test("versi Edge Runtime kosong langsung gagal tanpa mencoba unduh", () => {
  const panggilan = [];
  assert.throws(() => siapkanImageEdge("supabase", "/tmp/jalur-uji", (tool, args) => {
    panggilan.push([tool, args]);
    return JSON.stringify({ services: [] });
  }), /Versi image Edge Runtime lokal tidak ditemukan/);
  assert.deepEqual(panggilan, [versiCli]);
});
