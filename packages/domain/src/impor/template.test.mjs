import assert from "node:assert/strict";
import { test } from "vitest";
import { buatTemplateImport } from "../../../../apps/web/app/central-kitchen/_bersama/template-import.ts";
import { bacaImpor } from "../../../../apps/web/app/central-kitchen/bahan-baku/baca-impor.ts";
import { bacaImporResep } from "../../../../apps/web/app/central-kitchen/acuan-produksi/baca-impor.ts";

test("template .xlsx data awal dibaca oleh parser dan tetap menerima CSV terpisah", () => {
  const excel = buatTemplateImport("data-awal");
  const { data, laporan } = bacaImpor(excel);
  assert.deepEqual(laporan, []);
  assert.deepEqual(data.bahan.map(({ nama, sku, satuan }) => [nama, sku, satuan.length]),
    [["Tepung Contoh", "CONTOH-TEPUNG", 2]]);
  assert.deepEqual(data.produk.map(({ nama, satuan_hasil }) => [nama, satuan_hasil]), [["CK-Roti Contoh", "g"]]);
  assert.deepEqual(data.supplier.map(({ nama }) => nama), ["Supplier Contoh"]);
  assert.deepEqual(bacaImpor(excel, "Nama,Keterangan\nMitra CSV,Uji").data.supplier,
    [{ nama: "Mitra CSV", keterangan: "Uji" }]);
});

test("template .xlsx resep dibaca dengan posisi HPP Database yang benar", () => {
  const hasil = bacaImporResep(buatTemplateImport("resep"), {
    bahan: [{ nama: "Tepung Contoh", sku: "CONTOH-TEPUNG", satuanDasar: "g" }],
    produk: [{ nama: "CK-Roti Contoh", satuanDasar: "g" }],
  });
  assert.deepEqual(hasil.laporan.masalah, []);
  assert.deepEqual(hasil.laporan.ditolak, []);
  assert.deepEqual(hasil.draf.map(({ nama, hasilStandar, baris }) => [nama, hasilStandar, baris[0].takaran]),
    [["CK-Roti Contoh", "200", "250"]]);
});
