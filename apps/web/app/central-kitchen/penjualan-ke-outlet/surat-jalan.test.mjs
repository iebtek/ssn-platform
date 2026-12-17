import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { tataSuratJalan, lebarSJ, logoTinggi, mmKePt } from "./surat-jalan.ts";

const contoh = JSON.parse(readFileSync(new URL(
  "../../../../../docs/modul/produksi-ck/referensi-surat-jalan/contoh-35-barang.json", import.meta.url,
)));
const data = {
  ...contoh, pencatat: contoh.dibuat_oleh, catatan: contoh.catatan_pengiriman,
};
const ukur = (teks, ukuran) => Array.from(teks).length * ukuran * 0.48;
const teks = (lembar) => lembar.isi.filter((isi) => isi.jenis === "teks").map((isi) => isi.nilai);

test("35 barang berurutan dalam satu halaman dengan kop dan penutup sekali", () => {
  const lembar = tataSuratJalan(data, ukur);
  assert.equal(lembar.length, 1);
  assert.deepEqual(lembar[0].barang, data.barang.map((b) => b.no));
  const isi = teks(lembar[0]);
  for (const nilai of ["Barang", "Jumlah", "Dibuat oleh", "Pembeli", "CENTRAL KITCHEN", "Catatan pengiriman", "Diserahkan", "Diterima", "Garis potong"]) {
    assert.equal(isi.filter((t) => t === nilai).length, 1);
  }
  const barang = isi.slice(isi.indexOf("Jumlah") + 1, isi.indexOf("Catatan pengiriman")).join("").replace(/\s/g, "");
  const angka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });
  assert.equal(barang, data.barang.map((b) => b.nama + b.varian + angka.format(b.jumlah) + b.satuan).join("").replace(/\s/g, ""));
  assert.ok(isi.join(" ").includes(data.catatan));
  assert.ok(!isi.some((t) => /Halaman|Bersambung|\bRp/.test(t)));
  const [logo] = lembar[0].isi.filter((item) => item.jenis === "logo");
  assert.equal(lebarSJ / mmKePt, 80);
  assert.equal(logo.lebar / mmKePt, 22);
  assert.ok(Math.abs(logoTinggi(logo.lebar) / mmKePt - 8.19) < 0.01);
});

test("barang tepat di batas, transaksi pendek, jumlah pecahan, dan barang tanpa varian", () => {
  const ringkas = { ...data, catatan: "" };
  const tujuh = tataSuratJalan({ ...ringkas, barang: data.barang.slice(0, 7) }, ukur);
  assert.deepEqual(tujuh.map((h) => h.barang.length), [7]);
  assert.ok(teks(tujuh[0]).includes("Surat Jalan"));
  assert.ok(teks(tujuh[0]).includes("Diserahkan"));
  const delapan = tataSuratJalan({ ...ringkas, barang: data.barang.slice(0, 8) }, ukur);
  assert.deepEqual(delapan.map((h) => h.barang.length), [8]);
  assert.ok(delapan[0].tinggi > tujuh[0].tinggi);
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
  assert.deepEqual(lembar.map((h) => h.barang), [[1]]);
  assert.ok(teks(lembar[0]).filter((t) => /Bumbu|Kemasan/.test(t)).length > 2);
  assert.equal(lembar.flatMap(teks).join(" ").split(kata).length - 1, 450);
  assert.ok(lembar.every((h) => h.isi.length > 5));
  for (const h of lembar) {
    for (const i of h.isi) {
      const lebar = i.jenis === "teks" ? ukur(i.nilai, i.ukuran) : i.jenis === "logo" ? i.lebar : i.sampai - i.x;
      const awal = i.jenis === "teks" && i.kanan ? i.x - lebar : i.x;
      const akhir = i.jenis === "teks" && i.kanan ? i.x : i.x + lebar;
      assert.ok(awal >= mmKePt - 0.01, JSON.stringify(i));
      assert.ok(akhir <= lebarSJ - mmKePt + 0.01, JSON.stringify(i));
      assert.ok(i.y <= h.tinggi - 10, JSON.stringify(i));
    }
    const catatanTerakhir = h.isi.findLast((i) => i.jenis === "teks" && i.nilai.includes(kata));
    const tandaTangan = h.isi.find((i) => i.jenis === "teks" && i.nilai === "Diserahkan");
    assert.ok(tandaTangan.y > catatanTerakhir.y);
  }
});
