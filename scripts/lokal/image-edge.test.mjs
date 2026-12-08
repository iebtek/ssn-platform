import assert from "node:assert/strict";
import { test } from "node:test";
import { siapkanImageEdge } from "./image-edge.mjs";

const versi = "v1.79.5";
const image = "public.ecr.aws/supabase/edge-runtime:" + versi;
const layanan = JSON.stringify({ services: [{ name: "supabase/edge-runtime", local: versi }] });
const versiCli = ["supabase", ["services", "--output-format", "json"]];
const periksa = ["docker", ["image", "inspect", image]];
const unduh = ["docker", ["pull", image]];

test("memakai image Edge yang sudah ada untuk versi CLI", () => {
  const panggilan = [];
  siapkanImageEdge("supabase", "/tmp/jalur-uji", (tool, args, opsi) => {
    panggilan.push([tool, args]);
    if (tool !== "supabase") return;
    assert.equal(opsi.cwd, "/tmp/jalur-uji");
    return layanan;
  });
  assert.deepEqual(panggilan, [versiCli, periksa]);
});

test("mengunduh image versi CLI dan mencoba lagi bila unduhan pertama gagal", () => {
  const panggilan = [];
  let jumlahUnduh = 0;
  siapkanImageEdge("supabase", "/tmp/jalur-uji", (tool, args, opsi) => {
    panggilan.push([tool, args]);
    if (tool === "supabase") return layanan;
    if (args[0] === "image") throw new Error("Image belum ada");
    assert.equal(opsi.timeout, 180_000);
    if (++jumlahUnduh === 1) throw new Error("Unduhan putus");
  });
  assert.deepEqual(panggilan, [versiCli, periksa, unduh, unduh]);
});

test("dua kegagalan unduhan menghentikan persiapan Edge", () => {
  const galat = new Error("Unduhan gagal");
  let jumlahUnduh = 0;
  assert.throws(() => siapkanImageEdge("supabase", "/tmp/jalur-uji", (tool, args) => {
    if (tool === "supabase") return layanan;
    if (args[0] === "pull") jumlahUnduh++;
    throw galat;
  }), galat);
  assert.equal(jumlahUnduh, 2);
});
