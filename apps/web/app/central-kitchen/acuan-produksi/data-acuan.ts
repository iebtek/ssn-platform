"use client";

import { db, galatKoneksiCK, pesanGalatCK } from "@ssn/db";
import type { JadwalOpname } from "@ssn/domain";
import type { Kategori } from "../_bersama/atur-kategori";
import { bahanCK, kategoriCK, satuanDasarCK, semua } from "../_bersama/master-ck";
import { useMuatDaftar } from "../_bersama/muat";
import type { Bahan, Packing, Produk, Versi } from "./resep";

type KategoriRPC = {
  ck_kategori_daftar: { argumen: { jenis: "produk" }; hasil: Kategori[] };
  ck_kategori_ubah: { argumen: { id: string; nama: string }; hasil: null };
  ck_kategori_tambah: { argumen: { nama: string; jenis: "produk" }; hasil: string };
  ck_kategori_hapus: { argumen: { id: string }; hasil: null };
};

async function kategoriRPC<K extends keyof KategoriRPC>(nama: K, argumen: KategoriRPC[K]["argumen"]) {
  const klien = db();
  const rpc = klien.rpc.bind(klien) as unknown as (nama: K, argumen: KategoriRPC[K]["argumen"]) =>
    PromiseLike<{ data: KategoriRPC[K]["hasil"]; error: { message: string } | null }>;
  const hasil = await rpc(nama, argumen);
  if (hasil.error) throw new Error(hasil.error.message);
  return hasil.data;
}
type RPC = {
  ck_acuan_produksi: ProdukDB[];
  ck_acuan_packing: PackingDB[];
  ck_daftar_satuan_kemasan: Kategori[];
  ck_acuan_baru: { produk_id: string; versi_id: string };
  ck_simpan_draf_resep: string;
  ck_aktifkan_resep: { versi_id: string; peringatan?: string };
  ck_buang_draf_resep: null;
  ck_hapus_produk: null;
  ck_nonaktifkan_produk: null;
  ck_simpan_acuan_packing: string;
  ck_hapus_acuan_packing: null;
  ck_atur_satuan_kemasan: string;
  ck_impor_resep_draf: RingkasanImpor;
};

export type RingkasanImpor = { dibuat: number; dilewati: number; perlu_tinjau: number };
export type Sumber = Bahan & { sku: string; kategori?: string; aktif: boolean };
type HargaDB = Record<string, { n: number; d: number } | null>;
type ModalDB = { resep: { harga: HargaDB; bahan: number | null; tambahan: number | null;
  batch: number | null; perSatuan: number | null }; packing: Record<string, number | null> };
type VersiDB = {
  id: string; nomor: number; status: Versi["status"]; hasil_standar: number | null;
  biaya_tambahan_pct?: number | null; toleransi_waste_pct?: number;
  catatan?: string; berlaku_dari?: string; berlaku_sampai?: string; alasan_perubahan?: string;
  impor_perlu_tinjau?: boolean; hasil_sampingan_id?: string | null; modal?: ModalDB;
  baris?: { item_id: string; takaran: number | null; menyusut: boolean; catatan?: string | null }[];
  kemasan?: { acuan_packing_id: string; isi: number | null; varian_id?: string; modal_per_kemasan?: number | null }[];
};
type ProdukDB = {
  id: string; kode: string; nama: string; kategori_id: string | null; jenis_produk: Produk["jenis"];
  satuan_hasil: string; status: string; hasil_real_awal: number | null; versi: VersiDB[];
  frekuensi_opname?: JadwalOpname | null;
};
type PackingDB = {
  id: string; kode: string; nama: string; satuan_kemasan_id: string; status: string; modal: number | null;
  bahan?: { bahan_id: string; jumlah: number }[];
};

export async function acuanRPC<K extends keyof RPC>(nama: K, data: unknown = {}): Promise<RPC[K]> {
  const klien = db();
  const rpc = klien.rpc.bind(klien) as unknown as (nama: keyof RPC, argumen: { data: unknown }) => PromiseLike<{
    data: RPC[K]; error: { code: string; message: string } | null;
  }>;
  const hasil = await rpc(nama, { data });
  if (hasil.error) {
    const { code, message } = hasil.error;
    throw new Error(message.includes(galatKoneksiCK) ? galatKoneksiCK
      : code === "P0001" && !/^[A-Z_]+$/.test(message) ? message : pesanGalatCK(hasil.error));
  }
  return hasil.data;
}

export async function mutasiAcuan<K extends keyof RPC>(nama: K, data: unknown) {
  const hasil = await acuanRPC(nama, data);
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
  return hasil;
}

export async function simpanJadwalOpname(id: string, jadwal: JadwalOpname | null) {
  const { error } = await db().rpc("ck_ubah_jadwal_opname_produk", { p_produk_id: id, p_jadwal: jadwal });
  if (error) throw new Error(pesanGalatCK(error));
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
}

function produkUI(p: ProdukDB): Produk {
  return {
    id: p.id, kode: p.kode, nama: p.nama, kategoriId: p.kategori_id ?? "", jenis: p.jenis_produk,
    satuan: p.satuan_hasil, aktif: p.status === "aktif", hasilRealAwal: p.hasil_real_awal ?? undefined,
    jadwalOpname: p.frekuensi_opname ?? null,
    versi: p.versi.map((v) => ({
      id: v.id, nomor: v.nomor, status: v.status, hasil: v.hasil_standar ?? NaN,
      addCost: v.biaya_tambahan_pct ?? 0, toleransi: v.toleransi_waste_pct ?? 5,
      catatan: v.catatan ?? "", dari: v.berlaku_dari ?? undefined, sampai: v.berlaku_sampai ?? undefined,
      alasan: v.alasan_perubahan ?? undefined, perluTinjau: v.impor_perlu_tinjau,
      hasilSampinganId: v.hasil_sampingan_id, modalDb: v.modal,
      baris: (v.baris ?? []).map((b) => ({ id: b.item_id, takaran: b.takaran ?? NaN, menyusut: b.menyusut, catatan: b.catatan })),
      kemasan: (v.kemasan ?? []).map((k) => ({ id: k.acuan_packing_id, isi: k.isi ?? NaN, varianId: k.varian_id, modalDb: k.modal_per_kemasan })),
      hargaAktivasi: v.status === "Diganti" && v.modal?.resep?.harga ? {
        satuan: p.satuan_hasil,
        sumber: Object.fromEntries(Object.entries(v.modal.resep.harga).map(([id, harga]) => [id, harga?.d ? harga.n / harga.d : null])),
        packing: v.modal.packing,
      } : undefined,
    })),
  };
}

function packingUI(p: PackingDB): Packing {
  return { id: p.id, kode: p.kode, nama: p.nama, satuanId: p.satuan_kemasan_id,
    aktif: p.status === "aktif", modalDb: p.modal,
    baris: (p.bahan ?? []).map((b) => ({ id: b.bahan_id, takaran: b.jumlah })) };
}

async function isiRincian<T, H>(daftar: T[], baca: (item: T) => Promise<H>) {
  const hasil: H[] = [];
  for (let i = 0; i < daftar.length; i += 4)
    hasil.push(...await Promise.all(daftar.slice(i, i + 4).map(baca)));
  return hasil;
}

export async function bacaProduk(id: string) {
  const [item] = await acuanRPC("ck_acuan_produksi", { produk_id: id });
  if (!item) throw new Error("Produk tidak ditemukan.");
  return produkUI(item);
}
async function daftarProduk() {
  const [produk, impor] = await Promise.all([acuanRPC("ck_acuan_produksi"),
    semua((a, b) => db().from("ck_riwayat_status").select("dokumen_id")
      .eq("jenis_dokumen", "IMPR_RESEP").order("id").range(a, b))]);
  const pernahImpor = new Set(impor.map((r) => r.dokumen_id));
  return produk.map((p) => ({ ...produkUI(p), pernahImpor: pernahImpor.has(p.id) }));
}
const daftarRincianProduk = async () => isiRincian(await acuanRPC("ck_acuan_produksi"),
  (p) => p.versi.length ? bacaProduk(p.id) : Promise.resolve(produkUI(p)));
const daftarPacking = async () => isiRincian(await acuanRPC("ck_acuan_packing"), async (p) => {
  const [detail] = await acuanRPC("ck_acuan_packing", { id: p.id });
  return packingUI(detail ?? p);
});
const daftarSatuan = () => acuanRPC("ck_daftar_satuan_kemasan");
const daftarKategori = () => kategoriRPC("ck_kategori_daftar", { jenis: "produk" });

async function katalog() {
  const [bahan, produk, kategori, satuan, saldo] = await Promise.all([
    bahanCK(), semua((a, b) => db().from("ck_produk").select("id,nama,satuan_hasil,produk_induk_id").order("id").range(a, b)),
    kategoriCK(), satuanDasarCK(),
    semua((a, b) => db().from("ck_stok_saldo").select("item_id,harga_modal")
      .eq("jenis_item", "bahan").order("item_id").range(a, b)),
  ]);
  const harga = new Map(saldo.map(({ item_id, harga_modal }) => [item_id, harga_modal]));
  const dasar = new Map(satuan.filter((s) => s.urutan === 1).map((s) => [s.bahan_id, s.satuan]));
  const namaKategori = new Map(kategori.map(({ id, nama }) => [id, nama]));
  return { produk, bahan: bahan.map((b): Sumber => ({
    id: b.id, nama: b.nama, sku: b.sku, satuan: dasar.get(b.id) ?? "", harga: harga.get(b.id) ?? undefined,
    kategori: namaKategori.get(b.kategori_id ?? ""), aktif: b.status === "aktif",
  })) };
}

const lewatiRincian = () => Promise.resolve<Produk[] | undefined>(undefined);
export const useDaftarProduk = () => useMuatDaftar(daftarProduk, "acuan:produk");
export const useRincianProduk = (aktif: boolean) => useMuatDaftar(aktif ? daftarRincianProduk : lewatiRincian, aktif ? "acuan:rincian" : undefined);
export const useDaftarPacking = () => useMuatDaftar(daftarPacking, "acuan:packing");
export const useSatuanKemasan = () => useMuatDaftar(daftarSatuan, "acuan:satuan");
export const useKategoriProduk = () => useMuatDaftar(daftarKategori, "acuan:kategori");
export const useKatalogAcuan = () => useMuatDaftar(katalog, "acuan:katalog");

export async function simpanKategoriProduk(nama: string, id?: string) {
  if (id) await kategoriRPC("ck_kategori_ubah", { id, nama });
  else await kategoriRPC("ck_kategori_tambah", { nama, jenis: "produk" });
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
}
export async function hapusKategoriProduk(id: string) {
  await kategoriRPC("ck_kategori_hapus", { id });
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
}
export async function simpanSatuanKemasan(nama: string, id?: string) {
  await mutasiAcuan("ck_atur_satuan_kemasan", { aksi: id ? "ubah" : "tambah", nama, id });
}
export async function hapusSatuanKemasan(id: string) {
  await mutasiAcuan("ck_atur_satuan_kemasan", { aksi: "hapus", id });
}
