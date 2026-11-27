import { expect, test } from "@playwright/test";
import { pesanGalatCK } from "../packages/db/src/galat-ck";

test("P3a · rincian stok minus langsung dan per baris", () => {
  const rincian = {
    document: "ST-UJI",
    item: "Tepung contoh",
    available: 500,
    requested: 1000,
    base: "gram",
    unit: "pak",
    availableInUnit: 1,
    requestedInUnit: 2,
  };
  for (const data of [[rincian], [{ urutan: 1, galat: [rincian] }]]) {
    const teks = pesanGalatCK({ message: "STOK_MINUS", details: JSON.stringify(data) });
    expect(teks).toContain("ST-UJI · Tepung contoh tersedia 500 gram, diminta 1.000 gram");
    expect(teks).toContain("tersedia 1 pak, diminta 2 pak");
  }
  expect(pesanGalatCK({ message: "STOK_MINUS", details: "detail kosong" })).toContain("minus");
  expect(pesanGalatCK({ message: "ALASAN_VOID_WAJIB" })).toContain("alasan pembatalan");
});
