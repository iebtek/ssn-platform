import assert from "node:assert/strict";
import { test } from "node:test";
import { portJalur } from "./port.mjs";
import { jalankanMulaiCI } from "./mulai-ci.mjs";

test("jalur ci dan ci2 hanya tersedia di GitHub Actions", (t) => {
  const semula = process.env.GITHUB_ACTIONS;
  t.after(() => {
    if (semula === undefined) delete process.env.GITHUB_ACTIONS;
    else process.env.GITHUB_ACTIONS = semula;
  });

  delete process.env.GITHUB_ACTIONS;
  const pesan = { message: "Jalur ci dan ci2 khusus runner CI; agent pakai jalur 1–6" };
  for (const jalur of ["ci", "ci2"]) assert.throws(() => portJalur(jalur), pesan);
  process.env.GITHUB_ACTIONS = "false";
  for (const jalur of ["ci", "ci2"]) assert.throws(() => portJalur(jalur), pesan);
  assert.deepEqual(["1", "2", "3"].map((jalur) => portJalur(jalur).tes), [4211, 4221, 4231]);

  process.env.GITHUB_ACTIONS = "true";
  assert.deepEqual(portJalur("ci"), { id: "ssn-ck-jalur-ci", api: 60401, preview: 4240, tes: 4241 });
  assert.deepEqual(portJalur("ci2"), { id: "ssn-ck-jalur-ci2", api: 60501, preview: 4250, tes: 4251 });
  const layanan = ["1", "2", "3", "4", "5", "6", "ci", "ci2"].map(portJalur);
  const port = layanan.flatMap(({ api, preview, tes }) =>
    [preview, tes, ...Array.from({ length: 10 }, (_, i) => api + i - 1)]);
  port.push(57420, 57421, 57422, 57432, 57433);
  assert.equal(new Set(port).size, port.length);
});

test("jalur 4–6 memakai port sendiri dan jalur 7 ditolak", () => {
  assert.deepEqual(portJalur("4"), { id: "ssn-ck-jalur-4", api: 60601, preview: 4260, tes: 4261 });
  assert.deepEqual(portJalur("5"), { id: "ssn-ck-jalur-5", api: 60701, preview: 4270, tes: 4271 });
  assert.deepEqual(portJalur("6"), { id: "ssn-ck-jalur-6", api: 60801, preview: 4280, tes: 4281 });
  assert.throws(() => portJalur("7"), { message: "Pilih SSN_JALUR 1–6, ci, atau ci2." });
});

test("penyalaan Supabase CI diulang sekali sesudah pembersihan", () => {
  const langkah = [];
  let percobaan = 0;
  jalankanMulaiCI(
    () => {
      langkah.push("mulai");
      if (++percobaan === 1) throw new Error("tiruan gagal menyala");
      return "siap";
    },
    () => langkah.push("bersihkan"),
    { GITHUB_ACTIONS: "true" },
  );
  assert.deepEqual(langkah, ["mulai", "bersihkan", "mulai"]);
});

test("penyalaan di luar CI tidak diulang", () => {
  let percobaan = 0;
  assert.throws(() => jalankanMulaiCI(
    () => {
      percobaan++;
      throw new Error("tiruan gagal menyala");
    },
    () => assert.fail("pembersihan tidak boleh dipanggil"),
    { GITHUB_ACTIONS: "false" },
  ), /tiruan gagal menyala/);
  assert.equal(percobaan, 1);
});
