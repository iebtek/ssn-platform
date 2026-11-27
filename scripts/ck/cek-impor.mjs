import { siapkanImpor } from "../../packages/domain/src/impor/index.ts";
import { readFileSync } from "node:fs";

const {data, laporan} = siapkanImpor(JSON.parse(readFileSync(0, "utf8")));
const counts = {
  bahan: data.bahan.length, berSKU: data.bahan.filter(b => b.sku).length,
  tanpaSKU: data.bahan.filter(b => !b.sku).length, berharga: data.bahan.filter(b => b.harga_modal_awal).length,
  produk: data.produk.length, supplier: data.supplier.length,
};
console.log(counts);
console.log("Kemasan ulang", data.produk.filter(p => p.produk_induk).length);
for (const jenis of ["dilewati","peringatan","koreksi"]) {
  const alasan = {};
  for (const row of laporan.filter(r => r.jenis === jenis)) alasan[row.alasan] = (alasan[row.alasan] ?? 0) + 1;
  console.log(jenis, alasan);
}
if (Object.values(counts).some((n,i) => n !== [122,74,48,119,52,28][i])) process.exitCode = 1;
