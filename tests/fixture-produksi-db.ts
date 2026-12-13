import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, type TestInfo } from "@playwright/test";
import { sesiUji } from "./local-auth.mjs";
import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { pilihTanggal } from "./pilih-tanggal";

export const hariProduksi = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());


export function aksesProduksi(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url)) throw Error("P11d memakai Supabase lokal.");
  const permintaan = (path: string, data?: object) => fetch(url + "/rest/v1/" + path, {
    method: data ? "POST" : "GET",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: data && JSON.stringify({ data }),
  });
  const rpc = async <T,>(nama: string, data: object): Promise<T> => {
    const perluFoto = nama === "ck_simpan_faktur" && !("draf" in data && data.draf === true) && !("foto_nota" in data);
    const respons = await permintaan("rpc/" + nama, perluFoto ? { ...data, ...await dataFotoNotaUji(token) } : data);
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

export async function fixtureProduksi(standar = 100, awalan = "Saus", isiKemasan = 10) {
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
      kemasan: jenis === "Produk" ? [{ acuan_packing_id: packing, isi: isiKemasan }] : [],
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

export async function tanggalRencana(
  api: Pick<ReturnType<typeof aksesProduksi>, "rpc">,
  info: Pick<TestInfo, "parallelIndex" | "config">,
  jarakAwal = 90,
) {
  const terpakai = new Set((await api.rpc<{ tanggal: string }[]>("ck_rencana", {})).map((r) => r.tanggal));
  const tanggal = new Date(hariProduksi + "T00:00:00Z");
  // P11o mulai pada H+14, P8b pada H+30. Mulai kelompok ini pada H+90.
  // Langkah sebesar jumlah pekerja menjaga setiap pekerja di slotnya saat repeat atau retry.
  tanggal.setUTCDate(tanggal.getUTCDate() + jarakAwal + info.parallelIndex);
  const iso = () => tanggal.toISOString().slice(0, 10);
  while (terpakai.has(iso())) tanggal.setUTCDate(tanggal.getUTCDate() + info.config.workers);
  return iso();
}

export function pilihTanggalRencana(page: Page, tanggal: string) {
  return pilihTanggal(page, tanggal, "Tanggal Produksi");
}

export async function simpanRencanaLayar(page: Page, tombol: Locator, tanggal: string, status: "Aktif" | "Draf") {
  const [respons] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" &&
      new URL(r.url()).pathname === "/rest/v1/rpc/ck_simpan_rencana"),
    tombol.click(),
  ]);
  const hasil = await respons.json();
  expect(respons.ok(), `Simpan Rencana · ${respons.status()} · ${hasil.message ?? ""}`).toBe(true);
  expect(respons.request().postDataJSON()).toMatchObject({ data: { tanggal } });
  expect(hasil).toMatchObject({ id: expect.any(String), status });
  return hasil.id as string;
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

export async function fixtureRencana(info: TestInfo, jumlah = 2, dimasak = true, awalan = "Saus") {
  const uji = await fixtureProduksi(100, awalan);
  const namaLain = "Bumbu " + uji.kode;
  const produk = [
    { nama: uji.nama, id: uji.produkId }, { nama: uji.namaSub, id: uji.subId },
    ...(jumlah === 3 ? [{ nama: namaLain, id: await uji.produk(namaLain, "Sub Produk") }] : []),
  ];
  const tanggal = await tanggalRencana(uji, info);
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
