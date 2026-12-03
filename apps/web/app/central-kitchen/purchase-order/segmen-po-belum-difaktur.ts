import type { BarisPOBelumDifaktur } from "./data-po-belum-difaktur";

export function hitungSegmenPO(baris: readonly Pick<BarisPOBelumDifaktur, "umur" | "status" | "draf_faktur_id">[]) {
  const hitung = { lama: 0, draf: 0, sebagian: 0, menunggu: 0 };
  for (const po of baris) {
    if (po.umur > 7) hitung.lama++;
    else if (po.draf_faktur_id) hitung.draf++;
    else if (po.status === "Diproses") hitung.sebagian++;
    else hitung.menunggu++;
  }
  return hitung;
}
