import { randomUUID } from "node:crypto";
import { acuanPacking, bahan, produk, type Bahan } from "../apps/web/app/central-kitchen/log-produksi/contoh";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji } from "./local-auth.mjs";

export async function fixtureP8b(paralel: number, jumlahPekerja: number) {
  const kode = randomUUID().slice(0, 5);
  const nama = (teks: string) => teks.replace(/^\[Contoh\] /, "") + " " + kode;
  const owner = await sesiUji("qa-p8b-owner-" + kode, "owner", true);
  const inventory = await sesiUji("qa-p3a-inventory", "inventory", true);
  const api = aksesProduksi(owner.access_token);
  const { rpc } = api;
  const bahanStok = Object.entries(bahan).filter(([id]) => !["kulitSisa", "adonan", "kerupuk"].includes(id));
  const [supplier, pasangan] = await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: nama("Pemasok P8b"), telepon: "uji" }),
    Promise.all(bahanStok.map(async ([id, b]) => [id, await rpc<string>("ck_simpan_bahan", {
      nama: nama(b.nama), sku: "P8B-" + kode + "-" + id, satuan: [{ satuan: b.satuan, konversi_ke_dasar: 1 }],
    })] as const)),
  ]);
  const bahanId = Object.fromEntries(pasangan);
  await rpc("ck_simpan_faktur", { tanggal: hariProduksi, supplier_id: supplier, baris: bahanStok.map(([id, b]) => ({
    bahan_id: bahanId[id], satuan: b.satuan, qty: b.saldo, harga_satuan: b.harga,
  })) });

  const satuan = Object.fromEntries(await Promise.all(["botol", "pouch", "pack"].map(async (n) =>
    [n, await rpc<string>("ck_atur_satuan_kemasan", { aksi: "tambah", nama: nama(n) })] as const,
  )));
  const satuanKemasan = { botol150: "botol", botol250: "botol", refill: "pouch", vakum: "pack", plastik10: "pack" };
  const kemasan = Object.fromEntries(await Promise.all(Object.entries(acuanPacking).map(async ([id, k]) =>
    [id, await rpc<string>("ck_simpan_acuan_packing", {
      nama: nama(k.nama), satuan_kemasan_id: satuan[satuanKemasan[id as keyof typeof satuanKemasan]],
      bahan: k.bahan.map((b) => ({ bahan_id: bahanId[b], jumlah: 1 })),
    })] as const,
  )));
  const hasilSampingan = await rpc<{ produk_id: string }>("ck_acuan_baru", {
    nama: nama(bahan.kulitSisa.nama).replace("Minyak Bawang", "Minyak"), jenis: "Sub Produk", satuan_hasil: "g",
  });
  const produkId: Record<string, string> = { kulitSisa: hasilSampingan.produk_id };
  async function simpanProduk(p: typeof produk[number]) {
    const { produk_id, versi_id } = await rpc<{ produk_id: string; versi_id: string }>("ck_acuan_baru", {
      nama: nama(p.nama), jenis: p.jenis, satuan_hasil: p.satuan,
    });
    produkId[p.id] = produk_id;
    await rpc("ck_simpan_draf_resep", {
      produk_id, versi_id, hasil_standar: p.standar, biaya_tambahan_pct: p.biaya,
      toleransi_waste_pct: p.toleransi, hasil_sampingan_id: p.sampingan && produkId[p.sampingan],
      baris: p.resep.map((b) => ({
        jenis_item: b.bahan === "adonan" ? "produk" : "bahan",
        item_id: b.bahan === "adonan" ? produkId.adonan : bahanId[b.bahan], takaran: b.jumlah, menyusut: !!b.susut,
      })),
      kemasan: p.kemasan.map((k) => ({ acuan_packing_id: kemasan[k.id], isi: k.isi })),
    });
    await rpc("ck_aktifkan_resep", { versi_id, alasan_perubahan: "Fixture database P8b" });
  }
  for (const p of produk) if (p.id !== "wonton") await simpanProduk(p);
  // Spec lain mengambil tanggal kosong terdekat. Tiap pekerja P8b memakai pasangan tanggal sendiri di luar rentang itu.
  const tanggalTerpakai = new Set((await rpc<{ tanggal: string }[]>("ck_rencana", {})).map((r) => r.tanggal));
  function tanggalPada(jarak: number) {
    const hari = new Date(hariProduksi + "T00:00:00Z");
    hari.setUTCDate(hari.getUTCDate() + jarak);
    return hari.toISOString().slice(0, 10);
  }
  let jarak = 30 + 2 * paralel;
  while (tanggalTerpakai.has(tanggalPada(jarak)) || tanggalTerpakai.has(tanggalPada(jarak + 1))) jarak += 2 * jumlahPekerja;
  const tanggal = tanggalPada(jarak);
  const tanggalBaru = tanggalPada(jarak + 1);
  const simpanInventory = aksesProduksi(inventory.access_token).rpc;
  const { id } = await simpanInventory<{ id: string }>("ck_simpan_rencana", {
    tanggal, baris: [
      { produk_id: produkId.minyak, batch: 2, pic: "Tim masak pagi", prioritas: "Tinggi" },
      { produk_id: produkId.bumbu, batch: 1, pic: "Tim masak pagi", prioritas: "Sedang" },
      { produk_id: produkId.adonan, batch: 1, pic: "Tim siang", prioritas: "Tinggi" },
    ],
  });
  const [rencana] = await rpc<{ nomor: string; baris: { id: string; produk_id: string }[] }[]>("ck_rencana", { id });
  await simpanInventory("ck_simpan_log_masak", {
    rencana_baris_id: rencana.baris.find((b) => b.produk_id === produkId.adonan)!.id, tanggal, hasil_real: 24300,
  });
  await simpanProduk(produk[3]);
  return {
    tanggal, tanggalBaru, nomor: rencana.nomor, kode, bahan: (id: Bahan) => nama(bahan[id].nama),
    minyak: nama(produk[0].nama), bumbu: nama(produk[1].nama), adonan: nama(produk[2].nama), wonton: nama(produk[3].nama),
    botol150: nama(acuanPacking.botol150.nama), botol250: nama(acuanPacking.botol250.nama), satuanBotol: nama("botol"),
    pouch: nama(acuanPacking.refill.nama), plastik10: nama(acuanPacking.plastik10.nama),
  };
}
