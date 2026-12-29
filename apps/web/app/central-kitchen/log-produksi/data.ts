import { db, pesanGalatCK } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { kategoriCK, produkCK } from "../_bersama/master-ck";
import type { Log, LogMasak, Packing, Rencana } from "./sesi";

export type BarangProduksi = { id: string; nama: string; satuan: string; saldo: number; harga: number };
export type KemasanProduksi = {
  id: string; nama: string; produk: string; satuan: string; isi: number; aktif: boolean;
  bahan: { id: string; jumlah: number }[];
};
export type ResepProduksi = {
  id: string; produk_id: string; nama: string; jenis: "Produk" | "Sub Produk"; satuan: string; nomor: number;
  aktif: boolean; hasil_standar: number; toleransi: number; biaya: number; sampingan: string | null;
  bahan: { urutan: number; item_id: string; takaran: number; menyusut: boolean }[];
  kemasan: KemasanProduksi[];
};
export type KatalogProduksi = { versi: ResepProduksi[]; barang: Record<string, BarangProduksi> };
export const katalogKosong: KatalogProduksi = { versi: [], barang: {} };
type Kebutuhan = { kelompok: "masak" | "packing"; item_id: string; jumlah: number; stok: number; kurang: number };
type KepalaRencana = {
  id: string; tanggal: string; nomor: string; status: "Draf" | "Aktif" | "Void" | "Selesai"; dibuat_nama?: string | null;
  kebutuhan?: Kebutuhan[];
  baris: {
    id: string; produk_id: string; versi_id: string; batch: number; pic: string | null; prioritas: string | null;
    alasan_void: string | null; batch_void?: number; alasan_void_sisa?: string | null; void_nama?: string | null; void_pada?: string | null;
    packing: { varian_id: string; jumlah: number }[]; sisa_belum_dikemas?: number;
  }[];
};

type DataLog = {
  id: string; nomor: string; tanggal: string; produk_id: string; rencana_baris_id: string | null;
  batch: number; hasil_real: number; tidak_layak_masak?: number; foto_masak?: string[] | null;
  stok_terbuang_masak_id?: string | null; stok_terbuang_masak_nomor?: string | null; status: "Dimasak" | "Dipacking" | "Selesai" | "Void";
  status_qc: string | null; alasan_void: string | null;
  versi_id?: string; hasil_sampingan_id?: string | null; hasil_sampingan_qty?: number;
  pic_masak?: string | null; catatan?: string; dibuat_nama?: string | null; catatan_selesai?: string | null;
  sisa_belum_dikemas?: number; lebih_dari_standar?: number; modal_aktual_per_satuan?: number | null;
  bahan?: { item_id: string; berat_sebelum: number; berat_sesudah: number | null; harga_modal_saat_simpan: number }[];
  packing?: {
    id: string; tanggal: string; pic: string | null; jumlah_terbuang: number; catatan_qc: string;
    foto: string[]; stok_terbuang_id: string | null; stok_terbuang_nomor: string | null;
    baris: { varian_id: string; jumlah: number; tidak_lolos: number; modal_per_kemasan: number }[];
  }[];
};

type Peringatan = { item_id: string; barang: string; saldo_sesudah: number };
type HasilTulis = { id: string; peringatan?: Peringatan[] };
type InputMasak = {
  id?: string; produk_id: string; rencana_baris_id?: string; tanggal: string; batch: number;
  hasil_real: number; tidak_layak_masak: number; foto: string[]; hasil_sampingan_qty: number; pic_masak: string; catatan: string;
  bahan: { urutan: number; berat_sebelum?: number; berat_sesudah?: number }[];
};
type InputPacking = {
  id?: string; log_id: string; tanggal: string; pic: string; jumlah_terbuang: number; diisi_terbuang: boolean;
  catatan_qc: string; foto: string[]; baris: { varian_id: string; layak_jual: number; tidak_layak: number }[];
};
type Produksi = {
  ck_data_produksi: [object, { versi: ResepProduksi[]; barang: BarangProduksi[] }];
  ck_rencana: [{ id?: string; tanggal?: string; ringkas?: true }, KepalaRencana[]];
  ck_log_produksi: [{ id?: string; tanggal?: string; ringkas?: true }, DataLog[]];
  ck_simpan_rencana: [{ id?: string; tanggal: string; draf: boolean; baris: {
    produk_id: string; batch?: number; pic?: string; prioritas?: string; packing?: { varian_id: string; jumlah: number }[];
  }[] }, HasilTulis];
  ck_void_rencana: [{ id: string; baris: string[]; alasan_void: string }, HasilTulis];
  ck_simpan_log_masak: [InputMasak, HasilTulis];
  ck_simpan_packing: [InputPacking, HasilTulis];
  ck_selesaikan_log: [{ id: string; catatan: string }, HasilTulis];
  ck_void_log: [{ id: string; alasan_void: string }, HasilTulis];
};

export async function rpcProduksi<N extends keyof Produksi>(nama: N, input: Produksi[N][0]) {
  const { data, error } = await (db().rpc as unknown as (
    rpc: N, arg: { data: Produksi[N][0] },
  ) => PromiseLike<{ data: Produksi[N][1]; error: { message: string; details?: string } | null }>)(nama, { data: input });
  if (error) throw new Error(pesanGalatCK(error), { cause: error });
  return data;
}
export const muatKatalog = async (): Promise<KatalogProduksi> => {
  const { versi, barang } = await rpcProduksi("ck_data_produksi", {});
  return { versi, barang: Object.fromEntries(barang.map((b) => [b.id, b])) };
};
export const kunciKatalogProduksi = "produksi:katalog";
export async function identitasProduk() {
  const [produk, kategori] = await Promise.all([produkCK(), kategoriCK()]);
  const nama = new Map(kategori.map((k) => [k.id, k.nama]));
  return new Map(produk.map((p) => [p.id, { sku: p.kode, kategori: nama.get(p.kategori_id ?? "") }]));
}
export function resepProduksi(katalog: KatalogProduksi, produkId: string, versiId?: string) {
  return katalog.versi.find((r) => versiId ? r.id === versiId : r.produk_id === produkId && r.aktif);
}
export function dataBarang(katalog: KatalogProduksi, id: string): BarangProduksi {
  return katalog.barang[id] ?? { id, nama: "—", satuan: "", harga: 0, saldo: 0 };
}
function barisRencana(h: KepalaRencana): Rencana[] {
  return h.baris.map((r) => ({
    id: r.id, kepalaId: h.id, tanggal: h.tanggal, produk: r.produk_id, versiId: r.versi_id, batch: r.batch,
    batchVoid: r.batch_void, alasanVoidSisa: r.alasan_void_sisa ?? undefined,
    pic: r.pic ?? "", prioritas: r.prioritas ?? "", dibuatOleh: h.dibuat_nama ?? undefined, void: !!r.alasan_void,
    alasanVoid: r.alasan_void ?? undefined, pelakuVoid: r.void_nama ?? undefined, waktuVoid: r.void_pada ?? undefined,
    packing: Object.fromEntries(r.packing.map((p) => [p.varian_id, p.jumlah])),
    sisa: r.sisa_belum_dikemas,
  }));
}
export async function daftarRencana(tanggal?: string) {
  return (await rpcProduksi("ck_rencana", { ringkas: true, tanggal })).map((h) => ({ id: h.id, tanggal: h.tanggal, nomor: h.nomor, status: h.status, baris: barisRencana(h) }));
}
export async function detailRencana(id: string) {
  const [h] = await rpcProduksi("ck_rencana", { id });
  if (!h) throw Error("Rencana tidak ditemukan.");
  return { id: h.id, tanggal: h.tanggal, nomor: h.nomor, status: h.status, baris: barisRencana(h), kebutuhan: h.kebutuhan ?? [] };
}
export function dariDataLog(d: DataLog): Log {
  const hasilSampingan = d.hasil_sampingan_qty ?? 0;
  const masak: LogMasak = {
    tanggal: d.tanggal, batch: d.batch, hasil: d.hasil_real, tidakLayak: d.tidak_layak_masak ?? 0, foto: d.foto_masak ?? [],
    terbuangId: d.stok_terbuang_masak_id ?? undefined, terbuangNomor: d.stok_terbuang_masak_nomor ?? undefined, pic: d.pic_masak ?? "", catatan: d.catatan ?? "",
    timbang: Object.fromEntries((d.bahan ?? []).flatMap((b) => b.berat_sesudah === null ? [] : [[b.item_id, b.berat_sesudah]])),
    sebelum: Object.fromEntries((d.bahan ?? []).map((b) => [b.item_id, b.berat_sebelum])),
    sampingan: d.hasil_sampingan_id && hasilSampingan > 0 ? [{ barang: d.hasil_sampingan_id, jumlah: hasilSampingan }] : [],
    harga: Object.fromEntries((d.bahan ?? []).map((b) => [b.item_id, b.harga_modal_saat_simpan])),
  };
  const packing: Packing[] = (d.packing ?? []).map((p) => ({
    id: p.id, tanggal: p.tanggal, pic: p.pic ?? "", dibuang: p.jumlah_terbuang, catatan: p.catatan_qc ?? "",
    fotoQC: p.foto, qcId: p.stok_terbuang_id ?? undefined, qcNomor: p.stok_terbuang_nomor ?? undefined,
    baris: p.baris.map((r) => ({ id: r.varian_id, jumlah: r.jumlah, gagal: r.tidak_lolos, modal: r.modal_per_kemasan })),
  }));
  return {
    id: d.id, nomor: d.nomor, rencanaId: d.rencana_baris_id ?? undefined, produk: d.produk_id, versiId: d.versi_id,
    masak, packing, pencatat: d.dibuat_nama ?? "—", selesai: d.status === "Selesai",
    tahap: d.status, qc: d.status_qc ?? undefined, lebih: d.lebih_dari_standar, sisa: d.sisa_belum_dikemas,
    modal: d.modal_aktual_per_satuan, alasanVoid: d.alasan_void ?? undefined, catatanSelesai: d.catatan_selesai ?? undefined,
  };
}
export const daftarLog = async () => (await rpcProduksi("ck_log_produksi", { ringkas: true })).map(dariDataLog);
export const logPadaTanggal = async (tanggal: string) => (await rpcProduksi("ck_log_produksi", { tanggal })).map(dariDataLog);
export async function detailLog(id: string) {
  const [d] = await rpcProduksi("ck_log_produksi", { id });
  if (!d) throw Error("Log Produksi tidak ditemukan.");
  return dariDataLog(d);
}
export const kabariProduksi = () => window.dispatchEvent(new Event("ssn:mutasi-ck"));
export function peringatanProduksi(hasil: HasilTulis, katalog: KatalogProduksi) {
  return (hasil.peringatan ?? []).map((p) =>
    p.barang + " minus " + formatNumber(Math.abs(p.saldo_sesudah)) + " " + dataBarang(katalog, p.item_id).satuan,
  ).join(" · ");
}
