import { db, pesanGalatCK } from "@ssn/db";
import { formatNumber, invoiceSubtotal } from "@ssn/domain";
export const alamatFaktur = "/outlet/faktur-pembelian/";
export const statusFaktur = ["Draf", "Diterima", "Void"] as const;
export type StatusFaktur = typeof statusFaktur[number];
export type AksiFaktur = "lihat" | "ubah" | "final" | "hapus" | "void" | "cetak" | "cek";
export type Satuan = { id: string; nama: string; sku: string | null; faktor: number; harga_luar: number | null; harga_ck: number | null; alasan_harga: string | null };
export type Bahan = { id: string; nama: string; sku: string | null; satuan: Satuan[] };
export type Baris = { id: string; satuan_id: string | null; po_baris_id: string | null; bahan_id: string; nama: string; satuan: string; konversi: number; qty: number | null; harga_awal: number | null; harga_satuan: number | null; subtotal: number | null; alasan_harga: string | null; sku?: string | null; harga_po?: number | null; satuan_dasar?: string | null };
export type Ringkas = { id: string; outlet_id: string; outlet_nama: string; nomor: string; tanggal: string; supplier_nama: string; nomor_nota: string | null; alasan_tanpa_nota: string | null; status: StatusFaktur; cek: string | null; total: number; barang: string[]; nomor_po: string | null; boleh_cek?: boolean };
export type PerluCek = { id: string; nomor: string; tanggal: string; supplier_nama: string; outlet_id: string; umur_hari: number; beda: string; selisih: number | null };
export type Detail = Ringkas & { po_id: string | null; supplier_id: string | null; alasan_cek: string | null; kecocokan: { id: string; jumlahNota: number | null; hargaNota: number | null; hargaSatuanFaktur?: number | null; satuanNota?: string | null; jumlahBeda?: boolean; satuanBeda?: boolean }[] | null; revisi: number; foto: string[]; catatan: string; mulai_baca: string | null; pencatat: string | null; baris: Baris[]; riwayat: { aksi: string; alasan: string | null; waktu: string; pelaku: string | null }[]; pengambilan?: { tanggal: string; status: string; tujuan: string } | null; boleh_cek: boolean };
export type Opsi = { outlet: { id: string; nama: string }[]; supplier: { id: string; nama: string; status: string }[]; bahan: Bahan[]; po?: { id: string; nomor: string; outlet_id: string; supplier_id: string | null; sumber: "CK" | "supplier_luar"; faktur_draf_id: string | null; baris: { po_baris_id: string; bahan_id: string; nama: string; satuan: string; konversi: number; harga_satuan: number | null; sisa_dasar: number }[] } | null; daftar_po: { id: string; nomor: string; supplier_nama: string; outlet_id: string; faktur_draf_id: string | null; umur_hari: number; status: string; jumlah_barang: number; barang_diterima: number }[] };
export type Isian = { outlet_id: string; tanggal: string; po_id: string | null; sumber: "CK" | "supplier_luar"; supplier_id: string | null; nomor_nota: string; tanpa_nota: boolean; alasan_tanpa_nota: string; foto: string[]; catatan: string; baris: { bahan_id: string; po_baris_id?: string | null; satuan_id: string | null; konversi: number; qty: string; harga_satuan: string }[] };
export type SaringanFaktur = { outlet_id?: string; cari?: string; awal?: string; akhir?: string; status?: string[]; cek?: string[]; supplier?: string[]; tanpa_nota?: boolean };
type Kontrak = {
  outlet_daftar_faktur: [SaringanFaktur & { halaman?: number; ukuran?: number }, { daftar: Ringkas[]; total: number; status: Record<string, number>; perlu_cek: PerluCek[] }];
  outlet_opsi_faktur: [{ outlet_id?: string; po_id?: string }, Opsi];
  outlet_detail_faktur: [{ id: string; cetak?: boolean }, Detail];
  outlet_simpan_faktur: [Omit<Isian, "baris"> & { baris: (Omit<Isian["baris"][number], "qty" | "harga_satuan"> & { qty: string | null; harga_satuan: string | null })[]; id?: string; revisi?: number; permintaan: string; final: boolean }, { id: string; nomor: string; status: StatusFaktur; revisi: number; cek: string | null }];
  outlet_aksi_faktur: [{ id: string; revisi: number; permintaan: string; aksi: "hapus" | "void" | "cek"; alasan?: string; harga?: Record<string, number>; pakai?: "dasar" }, { id: string; status: StatusFaktur; revisi: number; cek: string | null }];
};
export async function rpcFaktur<K extends keyof Kontrak>(nama: K, data: Kontrak[K][0]): Promise<Kontrak[K][1]> {
  const client = db() as unknown as { rpc: (nama: string, args: { data: unknown }) => Promise<{ data: unknown; error: { code?: string; message: string } | null }> };
  const hasil = await client.rpc(nama, { data });
  if (hasil.error) throw new Error(hasil.error.code === "42501" ? "Aksi ini tidak tersedia untuk peranmu." : hasil.error.code === "P0001" ? hasil.error.message : pesanGalatCK(hasil.error));
  return hasil.data as unknown as Kontrak[K][1];
}
export const angka = (v: number | null | undefined) => v == null ? "" : formatNumber(v);
export const subtotal = (qty: string, harga: string) => qty && harga ? invoiceSubtotal(qty, harga) : null;
export const normalisasiAngka = (nilai: string) => nilai.trim().replaceAll(".", "").replace(",", ".");
export async function daftarFaktur(data: SaringanFaktur) {
  const ukuran = 100;
  const awal = await rpcFaktur("outlet_daftar_faktur", { ...data, halaman: 1, ukuran });
  const lanjut = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(awal.total / ukuran) - 1) },
    (_, i) => rpcFaktur("outlet_daftar_faktur", { ...data, halaman: i + 2, ukuran })));
  return { ...awal, daftar: [...new Map([awal, ...lanjut].flatMap((p) => p.daftar).map((p) => [p.id, p])).values()] };
}
export function tindakan(d: Pick<Ringkas,"status"|"boleh_cek">, bolehUbah: boolean, periksa: boolean): AksiFaktur[] {
  if (d.status === "Draf") return bolehUbah ? ["lihat","hapus","ubah","final"] : ["lihat"];
  if (d.status === "Diterima") return ["lihat",...(periksa && d.boleh_cek ? ["cek" as const] : []),...(periksa ? ["void" as const] : []),"cetak"];
  return ["lihat"];
}
export const labelCek = (cek: string | null) => cek === "Menunggu baca" ? "Dibaca AI…" : cek;
export function isianAwal(d: Detail): Isian {
  return { outlet_id: d.outlet_id, tanggal: d.tanggal, po_id: d.po_id, sumber: d.supplier_id ? "supplier_luar" : "CK", supplier_id: d.supplier_id,
    nomor_nota: d.nomor_nota ?? "", tanpa_nota: !!d.alasan_tanpa_nota, alasan_tanpa_nota: d.alasan_tanpa_nota ?? "", foto: d.foto, catatan: d.catatan,
    baris: d.baris.map(b => ({ bahan_id: b.bahan_id, po_baris_id: b.po_baris_id ?? undefined, satuan_id: b.satuan_id, konversi: b.konversi, qty: angka(b.qty), harga_satuan: angka(b.harga_satuan) })) };
}
// Server tetap penentu; ini hanya supaya dialog Final tidak terbuka untuk isian yang pasti ditolak.
export function validasiFinal(isi: Isian) {
  if (!isi.outlet_id) return "Pilih outlet.";
  if (!isi.sumber || isi.sumber === "supplier_luar" && !isi.supplier_id) return "Pilih supplier.";
  if (!isi.baris.length) return "Pilih minimal satu barang.";
  if (isi.baris.some(b => !(Number(normalisasiAngka(b.qty)) > 0))) return "Isi jumlah setiap barang.";
  if (isi.sumber === "supplier_luar" && isi.baris.some(b => !b.harga_satuan)) return "Isi harga setiap barang.";
  if (isi.tanpa_nota && !isi.alasan_tanpa_nota.trim()) return "Isi alasan tidak ada nota.";
  if (!isi.foto.length) return (isi.tanpa_nota ? "Foto barang" : "Foto nota") + " wajib saat Simpan Final.";
  if (isi.sumber === "CK" && !isi.tanpa_nota && !isi.nomor_nota.trim()) return "Nomor nota Central Kitchen wajib diisi.";
  return "";
}
export async function bacaUlangNota(id: string) {
  const { error } = await db().functions.invoke("nota-baca", { body: { id, ruang: "outlet", ulang: true }, timeout: 60000 });
  if (error) throw new Error("Nota belum terbaca. Coba Baca ulang.");
}
export async function simpanFaktur(isi: Isian, final: boolean, permintaan: string, awal?: Pick<Detail,"id"|"revisi"> | null) {
  const hasil = await rpcFaktur("outlet_simpan_faktur", { ...isi, po_id: isi.po_id || null, supplier_id: isi.supplier_id || null,
    baris: isi.baris.map(b => ({ ...b, satuan_id: b.satuan_id || null, po_baris_id: b.po_baris_id || null,
      qty: b.qty ? normalisasiAngka(b.qty) : null, harga_satuan: b.harga_satuan ? normalisasiAngka(b.harga_satuan) : null })),
    permintaan, final, id: awal?.id, revisi: awal?.revisi });
  if (final && isi.foto.length && !isi.tanpa_nota) void db().functions.invoke("nota-baca", { body: { id: hasil.id, ruang: "outlet" }, timeout: 20000 });
  return hasil;
}
