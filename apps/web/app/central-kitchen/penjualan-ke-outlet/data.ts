import { db, pesanGalatCK } from "@ssn/db";
import { labelPeran, type Peran } from "@ssn/domain/peran";
import { semua } from "../_bersama/master-ck";
import { angka, hargaManual, type Barang, type Nota } from "./nota";

type JenisItem = "bahan" | "produk";
type Katalog = {
  jenis_item: JenisItem; item_id: string; sku: string; nama: string; nama_varian: string; satuan: string;
  kelompok_id: string | null; kelompok_nama: string; kategori: string | null;
  stok_ck: number; harga_jual: number | null; harga_modal: number | null;
};
type Kepala = {
  id: string; nomor: string; tanggal: string; pembeli_id: string;
  pembeli_nama: string; pembeli_telepon: string; status: Nota["status"];
  total: number; catatan: string | null; barang: string[]; total_barang: number; peran_pembuat: Peran | null;
  diantar?: boolean; ambil_kapan?: string | null; antar_outlet_id?: string | null; antar_tanggal?: string | null;
};
type BarisNota = {
  item_id: string; jenis_item: JenisItem; nama_barang: string; satuan: string;
  qty: number | null; harga: number | null; harga_jual_master: number | null; harga_diubah: boolean;
};

export type KepalaNota = {
  id: string; nomor: string; tanggal: string; pembeliId: string; pembeli: string;
  telepon: string; status: Nota["status"]; total: number; catatan: string;
  barang: string[]; totalBarang: number;
};
const pesanServer = new Set([
  "Pilih barang yang bisa dijual.",
  "Pilih Pembeli yang masih aktif.",
  "Pilih barang dan isi jumlah serta Harga Jual pada setiap baris.",
  "Ada barang yang belum punya Harga Jual. Minta Owner mengisi Harga Produk, lalu tambahkan ulang barang itu.",
  "Harga baris hanya bisa diubah Owner atau Manager.",
  "Ambil kapan sudah lewat. Ganti tanggalnya.",
  "Outlet pembeli sudah nonaktif. Matikan Diantar Logistik atau ganti outlet Pembeli.",
]);

function kepala(r: Kepala): KepalaNota {
  return { id: r.id, nomor: r.nomor, tanggal: r.tanggal, pembeliId: r.pembeli_id, pembeli: r.pembeli_nama,
    telepon: r.pembeli_telepon, status: r.status, total: r.total, catatan: r.catatan ?? "",
    barang: r.barang, totalBarang: r.total_barang };
}

export async function daftarKatalog(): Promise<Barang[]> {
  const rows = await semua<Katalog>((a, b) => db().from("ck_harga_produk" as never)
    .select("jenis_item,item_id,sku,nama,nama_varian,satuan,kelompok_id,kelompok_nama,kategori,stok_ck,harga_jual,harga_modal")
    .order("jenis_item", { ascending: false }).order("kelompok_nama").order("kelompok_id")
    .order("nama_varian").order("item_id").range(a, b));
  return rows.map((r): Barang => {
    const base = { id: r.item_id, nama: r.nama, sku: r.sku, kategori: r.kategori ?? "Tanpa kategori",
      satuan: r.satuan, masuk: r.stok_ck, modal: r.harga_modal, harga: r.harga_jual };
    return r.jenis_item === "produk"
      ? { ...base, jenis: "Produk", induk: r.kelompok_nama, grupId: r.kelompok_id ?? r.kelompok_nama, varian: r.nama_varian }
      : { ...base, jenis: "Bahan Baku", bisaDijual: true };
  });
}

export async function daftarNota() {
  const rows = await semua<Kepala>((a, b) => db().from("ck_penjualan" as never)
    .select("id,nomor,tanggal,pembeli_id,pembeli_nama,pembeli_telepon,status,total,catatan,barang,total_barang")
    .order("tanggal", { ascending: false }).order("nomor", { ascending: false }).range(a, b));
  return rows.map(kepala);
}

export async function bacaNota(id: string): Promise<Nota> {
  const [[k], baris, riwayat] = await Promise.all([
    semua<Kepala>((a, b) => db().from("ck_penjualan" as never)
      .select("id,nomor,tanggal,pembeli_id,pembeli_nama,pembeli_telepon,status,total,catatan,barang,total_barang,peran_pembuat,diantar,ambil_kapan,antar_outlet_id,antar_tanggal")
      .eq("id", id).range(a, b)),
    semua<BarisNota>((a, b) => db().from("ck_penjualan_baris" as never)
      .select("item_id,jenis_item,nama_barang,satuan,qty,harga,harga_jual_master,harga_diubah")
      .eq("penjualan_id", id).order("urutan").range(a, b)),
    semua<{ id: number; status: string; waktu: string; catatan: string | null }>((a, b) => db().from("ck_riwayat_status")
      .select("id,status,waktu,catatan").eq("jenis_dokumen", "PJ").eq("dokumen_id", id).order("id").range(a, b)),
  ]);
  if (!k) throw new Error("Nota belum bisa dimuat.");
  return {
    ...kepala(k), pencatat: k.peran_pembuat ? labelPeran[k.peran_pembuat] : "Central Kitchen",
    diantar: k.diantar ?? true, ambilKapan: k.ambil_kapan ?? "",
    antar: k.antar_outlet_id ? { outlet: k.antar_outlet_id, tanggal: k.antar_tanggal ?? "" } : undefined,
    baris: baris.map((r) => ({ barang: r.item_id, jumlah: String(r.qty ?? ""), harga: String(r.harga ?? ""),
      hargaAwal: String(r.harga_jual_master ?? ""), hargaDiubah: r.harga_diubah,
      snapshot: { id: r.item_id, nama: r.nama_barang, sku: "", satuan: r.satuan, kategori: "", masuk: 0, modal: null, harga: null,
        ...(r.jenis_item === "bahan" ? { jenis: "Bahan Baku", bisaDijual: true } : { jenis: "Produk", induk: "", varian: "" }) },
    })),
    riwayat: riwayat.map((r) => ({ ...r, catatan: r.catatan ?? undefined })),
  };
}

type InputMutasi = {
  ck_ubah_harga_jual: { baris: { jenis_item: JenisItem; item_id: string; harga: number | null }[] };
  ck_simpan_penjualan: ReturnType<typeof isianNota>;
  ck_final_penjualan: ReturnType<typeof isianNota> | { id: string };
  ck_hapus_penjualan_draf: { id: string };
  ck_void_penjualan: { id: string; alasan_void: string };
};
type HasilNota = {
  id: string; nomor: string; status: Nota["status"];
  harga_diperbarui?: { barang: string; lama: number | null; baru: number | null }[];
  peringatan?: { barang: string; satuan: string; kurang: number }[];
  tugas_antar?: boolean;
};

export const jenisItem = (b: Barang): JenisItem => b.jenis === "Produk" ? "produk" : "bahan";
export function isianNota(nota: Nota, katalog: readonly Barang[]) {
  return { id: nota.id, tanggal: nota.tanggal, pembeli_id: nota.pembeliId, catatan: nota.catatan,
    diantar: nota.diantar ?? true, ambil_kapan: nota.ambilKapan ?? "",
    baris: nota.baris.map((r) => ({ jenis_item: jenisItem(r.snapshot ?? katalog.find((b) => b.id === r.barang)!),
      item_id: r.barang, qty: angka(r.jumlah) ?? null, harga: angka(r.harga) ?? null, harga_diubah: hargaManual(r) })),
  };
}

export async function mutasiPenjualan<N extends keyof InputMutasi>(nama: N, data: InputMutasi[N]) {
  const hasil = await db().rpc(nama as never, { data } as never);
  if (hasil.error) {
    const pesan = hasil.error.message;
    throw new Error(pesanServer.has(pesan) ? pesan : pesanGalatCK(hasil.error), { cause: hasil.error });
  }
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
  return hasil.data as unknown as HasilNota;
}
