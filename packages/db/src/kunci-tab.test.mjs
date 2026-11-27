import assert from "node:assert/strict";
import { test } from "node:test";
import { buatKunciTab } from "./kunci-tab.ts";

test("kunci tab menjaga urutan dan dilepas saat operasi gagal", async () => {
  const kunci = buatKunciTab();
  const urutan = [];
  const pertama = kunci("sesi", -1, async () => {
    urutan.push("mulai");
    await Promise.resolve();
    urutan.push("gagal");
    throw new Error("uji");
  });
  const kedua = kunci("sesi", -1, async () => { urutan.push("lanjut"); });
  await assert.rejects(pertama, /uji/);
  await kedua;
  assert.deepEqual(urutan, ["mulai", "gagal", "lanjut"]);
});

test("kunci yang tertahan dilewati setelah batas, tanpa mengulangi operasi", async () => {
  const kunci = buatKunciTab(10);
  let selesai;
  const pertama = kunci("sesi", -1, () => new Promise((resolve) => { selesai = resolve; }));
  let jumlah = 0;
  await kunci("sesi", -1, async () => { jumlah++; });
  selesai();
  await pertama;
  assert.equal(jumlah, 1);
});
