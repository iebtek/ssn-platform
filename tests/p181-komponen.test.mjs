import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith("/outlet/_produk/beda.ts") && specifier === "../_bersama/produk-logika") {
      return nextResolve("../_bersama/produk-logika.ts", context);
    }
    return nextResolve(specifier, context);
  },
});

let bedaEkstra, bedaPaket, bedaUtama, hargaKosong;
try {
  ({ bedaEkstra, bedaPaket, bedaUtama } = await import("../apps/web/app/outlet/_produk/beda.ts"));
  ({ hargaKosong } = await import("../apps/web/app/outlet/_bersama/produk-logika.ts"));
} finally {
  hook.deregister();
}

const outlets = [{ id: "01", nama: "Loceret", status: "Buka" }];

test("bedaUtama dan bedaPaket mencatat perubahan sakelar harga saluran tanpa diff semu", () => {
  const utamaA = {
    sku: "PU-001",
    nama: "Seblak",
    deskripsi: "",
    foto_path: null,
    kategori_id: null,
    kategori_nama: "",
    satuan_id: null,
    satuan_nama: "",
    harga: hargaKosong(12000),
    harga_saluran_aktif: false,
    favorit: false,
    jual_semua: true,
    outlet_ids: [],
    ekstra_ids: [],
    resep: { master: [], bahan: [] },
  };
  assert.deepEqual(
    bedaUtama(utamaA, { ...utamaA, harga_saluran_aktif: true }, outlets, []),
    ["Harga saluran aktif"],
  );
  assert.deepEqual(
    bedaUtama({ ...utamaA, harga_saluran_aktif: undefined }, utamaA, outlets, []),
    ["Isian lain juga berubah."],
  );

  const paketA = {
    sku: "PP-001",
    nama: "Paket",
    deskripsi: "",
    foto_path: null,
    kategori_id: null,
    kategori_nama: "",
    harga: hargaKosong(20000),
    harga_saluran_aktif: true,
    favorit: false,
    jual_semua: true,
    outlet_ids: [],
    isi: [],
  };
  assert.deepEqual(
    bedaPaket(paketA, { ...paketA, harga_saluran_aktif: false }, outlets),
    ["Harga saluran nonaktif"],
  );
});

test("bedaEkstra mencatat perubahan sakelar harga saluran per pilihan", () => {
  const ekstraA = {
    nama: "Topping",
    wajib: false,
    beberapa: true,
    jual_semua: true,
    outlet_ids: [],
    pilihan: [
      {
        id: "p1",
        nama: "Keju",
        tipe: "baru",
        harga: hargaKosong(3000),
        harga_saluran_aktif: false,
        resep: { master: [], bahan: [] },
      },
    ],
  };
  const ekstraB = {
    ...ekstraA,
    pilihan: [{ ...ekstraA.pilihan[0], harga_saluran_aktif: true }],
  };
  assert.deepEqual(bedaEkstra(ekstraA, ekstraB, outlets), ["Keju — Harga saluran aktif"]);
});
