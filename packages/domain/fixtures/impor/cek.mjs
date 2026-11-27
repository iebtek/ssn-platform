import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { siapkanImpor } from "../../src/impor/index.ts";
const src = JSON.parse(readFileSync(new URL("./contoh.json", import.meta.url)));
const { data, laporan } = siapkanImpor(src);
assert.equal(data.bahan.length,2);
assert.deepEqual(data.bahan[0].satuan.map(s => s.konversi_ke_dasar),["1","25","50"]);
assert.equal(data.bahan[1].harga_modal_awal,null);
assert.equal(data.bahan[0].harga_modal_awal,"3");
assert.equal(data.produk.length,3);
assert.equal(data.produk[0].produk_induk,"Pangan Uji");
assert.equal(data.produk[1].disimpan_sebagai_stok,true);
assert.equal(data.produk[2].jenis_produk,null);
assert.equal(data.supplier.length,1);
assert.deepEqual(laporan.filter(r => r.alasan==="Nama kembar").map(r => r.baris),[5,3]);
assert.ok(laporan.some(r => r.alasan==="Old/Riset"));
assert.throws(() => siapkanImpor({...src, bahan:[]}), /Judul kolom/);
// Aturan bernama di PRD diuji terpisah dari fixture pemasok dan bahan fiktif.
const extra = structuredClone(src);
extra.bahan.splice(2,0,[],["","","CK-Mie Telur","Pack",1],["","","Wonton","g"],
  ["","","Sereh","g",0,"Kotak"],["","","Tepung Tambahan","ml",3,"Liter (0 ml)","Botol (2 ml)"],
  ["","","Tepung Lain","pcs",1,"Pack (3 pcs)","pack (4 pcs)"]);
extra.produk.splice(2,0,[],["","","CK-Adonan Wonton"],["","","CK-Wonton",,,,,,,,,,2,"pcs"],
  ["","","CK-Bakso Keju",,,,,,,,,,2,"pcs"],["","","Gagal Uji"],["","","CK-Basreng"],["","","Bumbu Kuah Creamy Kerry"]);
extra.supplier.push([]);
const res = siapkanImpor(extra);
assert.ok(res.laporan.some(r=>r.jenis==="koreksi" && r.nilai==="750"));
assert.ok(res.laporan.some(r=>r.alasan==="Tanpa satuan hasil"));
assert.ok(res.laporan.some(r=>r.alasan==="Produk di master bahan"));
assert.ok(res.laporan.some(r=>r.alasan==="Konversi harus positif"));
assert.ok(res.laporan.some(r=>r.alasan==="Satuan berulang"));
