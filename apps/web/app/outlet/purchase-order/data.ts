import { db } from "@ssn/db";
import { formatNumber, invoiceSubtotal, parseNonNegativeNumber } from "@ssn/domain";
import type { IsianAmbil } from "../../central-kitchen/faktur-pembelian/pengambilan";

export const statusPO = ["Draf", "Menunggu", "Diproses", "Diterima", "Void"] as const;
type StatusPO = typeof statusPO[number];
export type AksiPO = "lihat" | "ubah" | "hapus" | "final" | "void" | "cetak" | "wa";
export type SupplierPO = { id: string; nama: string; status: "aktif" | "nonaktif" };
export type SatuanPO = { id: string; nama: string; sku: string | null; faktor: number;
  harga_luar: number | null; harga_ck: number | null; alasan_harga: string | null };
export type BahanPO = { id: string; nama: string; sku: string; satuan: SatuanPO[] };
export type RingkasPO = {
  id: string; nomor: string; tanggal: string; outlet_id: string; outlet_nama: string; supplier_id: string | null;
  supplier_nama: string; sumber: "CK" | "supplier_luar"; status: StatusPO; total: number;
};
export type BarisPO = {
  id: string; bahan_id: string; nama: string; satuan: string; konversi: number; qty: number | null;
  harga_satuan: number | null; subtotal: number | null; alasan_harga: string | null;
};
export type DetailPO = RingkasPO & {
  catatan: string; alasan_void: string | null; revisi: number; pencatat: string | null;
  baris: BarisPO[]; riwayat: { status: StatusPO; pelaku: string; waktu: string; alasan: string | null }[];
};
type DaftarPO = { daftar: (RingkasPO & { barang: string[]; total_barang: number })[];
  total: number; status: Partial<Record<StatusPO, number>> };
export type SaringanPO = { outlet_id: string; cari: string; supplier: string[]; status: string[]; awal?: string; akhir?: string };
export type POBelum = { id: string; nomor: string; tanggal: string; supplier_nama: string; status: "Menunggu" | "Diproses"; umur_hari: number; barang_diterima: number; barang_total: number; barang_tersisa: number; faktur_draf_id: string | null };
export type IsianPO = { outlet_id: string; tanggal: string; supplier: string; catatan: string; baris: IsianBarisPO[] };
export type IsianBarisPO = { bahan: string; satuan: string; qty: string; harga: string; asal?: BarisPO };
type Identitas = { id: string; revisi: number };

type Kontrak = {
  outlet_daftar_po: [SaringanPO & { halaman: number; ukuran: number }, DaftarPO];
  outlet_opsi_po: [{ outlet_id?: string }, { supplier: SupplierPO[]; supplier_filter?: SupplierPO[]; bahan: BahanPO[] }];
  outlet_detail_po: [{ id: string }, DetailPO];
  outlet_simpan_po: [ReturnType<typeof muatanPO>, Identitas & { nomor: string; status: StatusPO }];
  outlet_hapus_po: [Identitas, undefined];
  outlet_void_po: [Identitas & { alasan: string }, undefined];
  outlet_izin_kirim_po: [{ id: string }, string];
  outlet_po_belum_difaktur: [{ outlet_id?: string }, { baris: POBelum[] }];
};

export async function rpcPO<N extends keyof Kontrak>(nama: N, data: Kontrak[N][0]): Promise<Kontrak[N][1]> {
  const client = db() as unknown as { rpc: (nama: string, args: { data: unknown }) => Promise<{ data: unknown; error: { code?: string; message: string } | null }> };
  const hasil = await client.rpc(nama, { data });
  if (hasil.error) {
    const { code, message } = hasil.error;
    throw new Error(code === "42501" ? "Aksi ini tidak tersedia untuk peranmu."
      : message === "TIDAK_DITEMUKAN" ? "Purchase Order tidak ditemukan."
      : message === "DOKUMEN_TERKUNCI" ? "Purchase Order sudah terkunci."
      : code === "P0001" ? message : "Permintaan belum berhasil. Coba lagi.");
  }
  return hasil.data as Kontrak[N][1];
}

export async function daftarPO(data: SaringanPO) {
  const ukuran = 100;
  const awal = await rpcPO("outlet_daftar_po", { ...data, halaman: 1, ukuran });
  const lanjut = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(awal.total / ukuran) - 1) },
    (_, i) => rpcPO("outlet_daftar_po", { ...data, halaman: i + 2, ukuran })));
  return { ...awal, daftar: [...new Map([awal, ...lanjut].flatMap((p) => p.daftar).map((p) => [p.id, p])).values()] };
}

export function aksiPO(dok: RingkasPO, bolehUbah: boolean): AksiPO[] {
  if (dok.status === "Draf") return bolehUbah ? ["lihat", "ubah", "final", "hapus"] : ["lihat"];
  return ["lihat", "cetak", ...(dok.status !== "Void" && dok.sumber === "supplier_luar" ? ["wa" as const] : []),
    ...(dok.status !== "Void" && bolehUbah ? ["void" as const] : [])];
}

export const teksAngka = (nilai: number | null | undefined) => nilai == null ? "" : formatNumber(nilai);

export function hargaAwal(satuan: SatuanPO | undefined, ck: boolean) {
  return teksAngka(ck ? satuan?.harga_ck : satuan?.harga_luar);
}

export function subtotal(baris: IsianBarisPO) {
  return baris.qty && baris.harga ? invoiceSubtotal(baris.qty, baris.harga) : null;
}

export function muatanPO(isian: IsianPO, bahan: BahanPO[], awal: DetailPO | null,
  final: boolean, permintaan: string, pengambilan: IsianAmbil | null | undefined) {
  const ck = isian.supplier === "CK";
  return {
    id: awal?.id, revisi: awal?.revisi, permintaan, outlet_id: isian.outlet_id, tanggal: isian.tanggal,
    sumber: ck ? "CK" : "supplier_luar", supplier_id: ck ? null : isian.supplier || null,
    catatan: isian.catatan, final,
    baris: isian.baris.map((r) => ({
      bahan_id: r.bahan,
      satuan_id: r.satuan || bahan.find((b) => b.id === r.bahan)?.satuan.find((s) => s.nama === r.asal?.satuan)?.id,
      qty: parseNonNegativeNumber(r.qty), harga_satuan: ck ? null : parseNonNegativeNumber(r.harga),
    })),
    ...(!ck && pengambilan !== undefined ? { pengambilan } : {}),
  };
}
