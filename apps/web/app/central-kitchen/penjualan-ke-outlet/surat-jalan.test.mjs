import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { tataSuratJalan, lebarSJ, tinggiSJ, mmKePt } from "./surat-jalan.ts";

const contoh = JSON.parse(readFileSync(new URL(
  "../../../../../docs/modul/produksi-ck/referensi-surat-jalan/contoh-35-barang.json", import.meta.url,
)));
const data = {
  ...contoh, pencatat: contoh.dibuat_oleh, catatan: contoh.catatan_pengiriman,
};
const ukur = (teks, ukuran) => Array.from(teks).length * ukuran * 0.48;
const teks = (lembar) => lembar.isi.filter((isi) => isi.jenis === "teks").map((isi) => isi.nilai);

test("35 barang sesuai acuan, semua berurutan dan kop lengkap hanya di lembar pertama", () => {
  const lembar = tataSuratJalan(data, ukur);
  assert.deepEqual(lembar.map((h) => h.barang.length), [8, 10, 10, 7]);
  assert.deepEqual(lembar.flatMap((h) => h.barang), data.barang.map((b) => b.no));
  for (const [i, h] of lembar.entries()) {
    const isi = teks(h);
    assert.ok(isi.includes(`Halaman ${i + 1} dari 4`));
    assert.ok(isi.includes("BARANG"));
    assert.equal(isi.includes("Dibuat oleh"), i === 0);
    assert.equal(isi.includes("Pembeli"), i === 0);
    assert.equal(isi.includes(data.catatan), i === 3);
    assert.equal(isi.includes("Diterima"), i === 3);
    if (i < 3) assert.ok(isi.includes(`Bersambung ke halaman ${i + 2}`));
  }
});

test("barang tepat di batas, transaksi pendek, jumlah pecahan, dan barang tanpa varian", () => {
  const ringkas = { ...data, catatan: "" };
  const tujuh = tataSuratJalan({ ...ringkas, barang: data.barang.slice(0, 7) }, ukur);
  assert.deepEqual(tujuh.map((h) => h.barang.length), [7]);
  assert.ok(teks(tujuh[0]).includes("Surat Jalan"));
  assert.ok(teks(tujuh[0]).includes("Diserahkan"));
  const delapan = tataSuratJalan({ ...ringkas, barang: data.barang.slice(0, 8) }, ukur);
  assert.deepEqual(delapan.map((h) => h.barang.length), [7, 1]);
  const satu = tataSuratJalan({ ...ringkas, barang: [{ nama: "Tepung", jumlah: 1250.125, satuan: "g" }] }, ukur);
  assert.deepEqual(satu.map((h) => h.barang), [[1]]);
  assert.ok(teks(satu[0]).includes("1.250,125 g"));
});

test("nama, varian, dan catatan panjang tetap utuh di dalam tepi cetak", () => {
  const nama = "Bumbu".repeat(18);
  const varian = "Kemasan untuk pengiriman beku".repeat(5);
  const kata = "periksa";
  const catatan = (kata + " ").repeat(450).trim();
  const lembar = tataSuratJalan({ ...data, catatan, barang: [{ nama, varian, jumlah: 4, satuan: "kg" }] }, ukur);
  assert.deepEqual(lembar.flatMap((h) => h.barang), [1]);
  assert.ok(teks(lembar[0]).filter((t) => /Bumbu|Kemasan/.test(t)).length > 2);
  assert.equal(lembar.flatMap(teks).join(" ").split(kata).length - 1, 450);
  assert.ok(lembar.every((h) => h.isi.length > 5));
  for (const h of lembar) {
    for (const i of h.isi) {
      const lebar = i.jenis === "teks" ? ukur(i.nilai, i.ukuran) : 0;
      const awal = i.jenis === "teks" && i.kanan ? i.x - lebar : i.x;
      const akhir = i.jenis === "teks" && i.kanan ? i.x : i.x + lebar;
      assert.ok(awal >= 5 * mmKePt - 0.01, JSON.stringify(i));
      assert.ok(akhir <= lebarSJ - 5 * mmKePt + 0.01, JSON.stringify(i));
      assert.ok(i.y <= tinggiSJ - 10, JSON.stringify(i));
    }
  }
});
