import { readFileSync } from "node:fs";
import { bacaResepImpor, siapkanImpor } from "../../packages/domain/src/impor/index.ts";

try {
  const sumber = JSON.parse(readFileSync(0, "utf8"));
  const { data } = siapkanImpor(sumber);
  const masukan = {
    baris: sumber.resep,
    bahan: data.bahan.map(({ nama, sku, satuan }) => ({ nama, sku, satuanDasar: satuan[0].satuan })),
    produk: data.produk.map(({ nama, satuan_hasil, produk_induk }) =>
      ({ nama, satuanDasar: satuan_hasil, produkInduk: produk_induk })),
  };
  const { ringkasan, laporan, draf } = bacaResepImpor(masukan);
  console.log(JSON.stringify({
    ...ringkasan,
    bahanMaster: data.bahan.length,
    produkMaster: data.produk.length,
    draftPerluTinjau: draf.filter((item) => item.perluTinjau).length,
    perluKemasanJual: laporan.perluKemasanJual.length,
    ditolak: laporan.ditolak.length,
    dilewati: hitung(laporan.dilewati),
    masalah: hitung(laporan.masalah),
    peringatan: hitung(laporan.peringatan),
    cocokBahan: hitung(laporan.cocokBahan),
    hasilSampingan: laporan.hasilSampingan.length,
    pertanyaan: laporan.pertanyaan.length,
    hasilRealTersedia: draf.filter((item) => item.hasilRealAwal !== null).length,
  }, null, 2));
  if (process.argv.includes("--masalah")) {
    const namaMasalah = [...laporan.masalah, ...laporan.peringatan, ...laporan.pertanyaan, ...laporan.ditolak];
    for (const { kode, produk, sumber } of namaMasalah) {
      console.log([kode, produk, sumber].filter(Boolean).join(" · "));
    }
  }
} catch {
  console.error("Gagal memeriksa baris resep. Periksa tab dan judul kolom.");
  process.exitCode = 1;
}

function hitung(daftar) {
  const jumlah = new Map();
  for (const { kode } of daftar) jumlah.set(kode, (jumlah.get(kode) ?? 0) + 1);
  return Object.fromEntries(jumlah);
}
