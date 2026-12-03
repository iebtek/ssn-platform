import assert from "node:assert/strict";
import test from "node:test";
import { hitungSegmenPO } from "../apps/web/app/central-kitchen/purchase-order/segmen-po-belum-difaktur.ts";

test("Setiap PO masuk satu segmen; usia > 7 menang atas Draf, Draf menang atas Diproses", () => {
  const hasil = hitungSegmenPO([
    { umur: 9, status: "Diproses", draf_faktur_id: "draf-1" },
    { umur: 8, status: "Menunggu", draf_faktur_id: null },
    { umur: 7, status: "Diproses", draf_faktur_id: "draf-2" },
    { umur: 2, status: "Diproses", draf_faktur_id: null },
    { umur: 0, status: "Menunggu", draf_faktur_id: null },
  ]);
  assert.deepEqual(hasil, { lama: 2, draf: 1, sebagian: 1, menunggu: 1 });
  assert.deepEqual(hitungSegmenPO([]), { lama: 0, draf: 0, sebagian: 0, menunggu: 0 });
});
