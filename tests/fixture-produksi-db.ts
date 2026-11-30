import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { sesiUji } from "./local-auth.mjs";

export const hariProduksi = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());


export function aksesProduksi(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501)$/.test(url)) throw Error("P11d memakai Supabase lokal.");
  const permintaan = (path: string, data?: object) => fetch(url + "/rest/v1/" + path, {
    method: data ? "POST" : "GET",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: data && JSON.stringify({ data }),
  });
  const rpc = async <T,>(nama: string, data: object): Promise<T> => {
    const respons = await permintaan("rpc/" + nama, data);
    if (!respons.ok) throw Error(nama + " · " + respons.status + " · " + (await respons.json()).message);
    return respons.json();
  };
  async function saldo(id: string) {
    const respons = await permintaan("ck_daftar_stok?select=saldo&item_id=eq." + id);
    expect(respons.ok).toBe(true);
    return (await respons.json())[0]?.saldo ?? 0;
  }
  return { permintaan, rpc, saldo };
}

export async function fixtureProduksi(standar = 100, awalan = "Saus") {
  const kode = randomUUID().slice(0, 6);
  const sesi = await sesiUji("qa-p11d-" + kode, "owner", true);
  const api = aksesProduksi(sesi.access_token);
  const { rpc } = api;
  const namaBahan = "Tepung " + kode, namaPacking = "Wadah " + kode, nama = awalan + " " + kode, namaSub = "Adonan " + kode;
  const [bahan, wadah, supplier, satuan] = await Promise.all([
    rpc<string>("ck_simpan_bahan", { nama: namaBahan, sku: "T-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] }),
    rpc<string>("ck_simpan_bahan", { nama: namaPacking, sku: "W-" + kode, satuan: [{ satuan: "pcs", konversi_ke_dasar: 1 }] }),
    rpc<string>("ck_simpan_supplier", { nama: "Pemasok " + kode, telepon: "uji" }),
    rpc<string>("ck_atur_satuan_kemasan", { aksi: "tambah", nama: "Pcs " + kode }),
  ]);
  await rpc("ck_simpan_faktur", { tanggal: hariProduksi, supplier_id: supplier, baris: [
    { bahan_id: bahan, satuan: "g", qty: 50, harga_satuan: 10 },
    { bahan_id: wadah, satuan: "pcs", qty: 20, harga_satuan: 2 },
  ] });
  const packing = await rpc<string>("ck_simpan_acuan_packing", {
    nama: namaPacking, satuan_kemasan_id: satuan, bahan: [{ bahan_id: wadah, jumlah: 1 }],
  });
  async function produk(nama: string, jenis: "Produk" | "Sub Produk") {
    const p = await rpc<{ produk_id: string; versi_id: string }>("ck_acuan_baru", { nama, jenis, satuan_hasil: "g" });
    await rpc("ck_simpan_draf_resep", { ...p, hasil_standar: standar, biaya_tambahan_pct: 0,
      baris: [{ jenis_item: "bahan", item_id: bahan, takaran: 80, menyusut: true }],
      hasil_sampingan_id: jenis === "Produk" ? sampingan.produk_id : undefined,
      kemasan: jenis === "Produk" ? [{ acuan_packing_id: packing, isi: 10 }] : [],
    });
    await rpc("ck_aktifkan_resep", { versi_id: p.versi_id, alasan_perubahan: "Data uji P11d" });
    return p.produk_id;
  }
  const sampingan = await rpc<{ produk_id: string }>("ck_acuan_baru", {
    nama: "Remah " + kode, jenis: "Sub Produk", satuan_hasil: "g",
  });
  const produkId = await produk(nama, "Produk");
  const subId = await produk(namaSub, "Sub Produk");
  const katalog = await rpc<{ versi: { produk_id: string; kemasan: { id: string }[] }[] }>("ck_data_produksi", {});
  const varian = katalog.versi.find((r) => r.produk_id === produkId)!.kemasan[0].id;
  return { ...api, kode, nama, namaSub, namaBahan, namaPacking, bahan, wadah, produkId, subId, varian, produk };
}

export async function tanggalRencana(api: Pick<ReturnType<typeof aksesProduksi>, "rpc">) {
  const daftar = await api.rpc<{ tanggal: string }[]>("ck_rencana", {});
  const tanggal = new Date(hariProduksi + "T00:00:00Z");
  while (daftar.some((r) => r.tanggal === tanggal.toISOString().slice(0, 10))) tanggal.setUTCDate(tanggal.getUTCDate() + 1);
  return tanggal.toISOString().slice(0, 10);
}

export async function fixtureStatusLog() {
  const uji = await fixtureProduksi();
  const masak = () => uji.rpc<{ id: string }>("ck_simpan_log_masak", { produk_id: uji.subId, tanggal: hariProduksi, batch: 1, hasil_real: 100 });
  const selesai = await masak();
  await uji.rpc("ck_selesaikan_log", { id: selesai.id });
  const batal = await masak();
  await uji.rpc("ck_void_log", { id: batal.id, alasan_void: "Contoh dibatalkan" });
  const [[logSelesai], [logVoid]] = await Promise.all([selesai.id, batal.id].map((id) =>
    uji.rpc<{ nomor: string }[]>("ck_log_produksi", { id }),
  ));
  return { ...uji, selesai: selesai.id, batal: batal.id, nomorSelesai: logSelesai.nomor, nomorVoid: logVoid.nomor };
}

export async function fixtureRencana(jumlah = 2, dimasak = true, awalan = "Saus") {
  const uji = await fixtureProduksi(100, awalan);
  const namaLain = "Bumbu " + uji.kode;
  const produk = [
    { nama: uji.nama, id: uji.produkId }, { nama: uji.namaSub, id: uji.subId },
    ...(jumlah === 3 ? [{ nama: namaLain, id: await uji.produk(namaLain, "Sub Produk") }] : []),
  ];
  const tanggal = await tanggalRencana(uji);
  const { id } = await uji.rpc<{ id: string }>("ck_simpan_rencana", {
    tanggal, baris: produk.map((p) => ({ produk_id: p.id, batch: 1, pic: "Tim uji" })),
  });
  if (dimasak) {
    const [rencana] = await uji.rpc<{ baris: { id: string; produk_id: string }[] }[]>("ck_rencana", { id });
    await uji.rpc("ck_simpan_log_masak", {
      rencana_baris_id: rencana.baris.find((r) => r.produk_id === uji.subId)!.id, tanggal, hasil_real: 100,
    });
  }
  return { ...uji, id, tanggal, namaLain };
}
