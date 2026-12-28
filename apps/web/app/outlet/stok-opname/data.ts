import { db, pesanGalatCK } from "@ssn/db";
import { formatNumber, labelOutlet, susunOpnameHariIni, type BarisOpnameHariIni } from "@ssn/domain";
import type { Barang } from "../../central-kitchen/inventori-stok/data";
import type { detail } from "../../central-kitchen/stok-opname/transaksi";

export const alamatOpname = "/outlet/stok-opname/";
export const statusOpname = ["Draf", "Tersimpan", "Void"] as const;
export type Aksi = "lihat" | "ubah" | "final" | "hapus" | "void" | "cetak";

export type RingkasOpname = {
  id: string;
  nomor: string;
  tanggal: string;
  revisi: number;
  outlet_id: string;
  outlet_nama: string;
  status: (typeof statusOpname)[number];
  total_barang: number;
  barang: string[];
};

type Satuan = { id: string; nama: string; faktor: number; jumlah: number | null };
export type OpsiOpname = {
  id: string; nama: string; sku: string; satuan_dasar: string; stok_sistem?: number;
  satuan: Omit<Satuan,"jumlah">[];
};
type Baris = {
  id: string;
  bahan_id: string;
  nama: string;
  satuan_dasar: string;
  satuan: Satuan[];
  fisik: number | null;
  stok_sistem?: number | null;
  selisih_hitung?: number | null;
  awal?: boolean;
  telat_input?: number | null;
  rujukan_telat?: { dokumen_id: string; jenis: string; nomor: string; perubahan: number }[];
  catatan: string | null;
};
export type DetailOpname = Omit<RingkasOpname, "barang" | "total_barang"> & {
  catatan: string | null;
  baris: Baris[];
  riwayat: { status: string; peran: string; waktu: string; alasan: string | null }[];
};

type DokumenAksi = { id: string; revisi: number; permintaan: string };
type Kontrak = {
  outlet_daftar_opname: [{ outlet_id: string }, RingkasOpname[]];
  outlet_detail_opname: [{ id: string; cetak?: boolean }, DetailOpname];
  outlet_jadwal_opname: [{ outlet_id: string }, {
    tanggal: string;
    baris: (BarisOpnameHariIni & { outlet_id: string; outlet_nama: string; sudah_nomor: string | null })[];
    draf: { id: string; nomor: string; outlet_id: string }[];
  }];
  outlet_opsi_opname: [{ outlet_id: string; tanggal?: string; id?: string }, OpsiOpname[]];
  outlet_simpan_opname: [Partial<Pick<DokumenAksi,"id" | "revisi">> & Pick<DokumenAksi,"permintaan"> & {
    outlet_id: string; tanggal: string; final: boolean;
    catatan: string | null; baris: Pick<Baris,"bahan_id" | "satuan" | "catatan">[] },
    { id: string; outlet_id: string; revisi: number }];
  outlet_hapus_opname: [DokumenAksi, undefined];
  outlet_void_opname: [DokumenAksi & { alasan: string }, undefined];
};

export async function rpcOpname<K extends keyof Kontrak>(nama: K, data: Kontrak[K][0]): Promise<Kontrak[K][1]> {
  const hasil = await db().rpc(nama, { data });
  if (hasil.error) {
    const { message, code } = hasil.error;
    const pesan = message === "CETAK_TIDAK_TERSEDIA" ? "Cetak hanya tersedia untuk Opname yang masih Tersimpan."
      : code === "P0001" && message.includes(" ") ? message : pesanGalatCK(hasil.error);
    throw new Error(pesan);
  }
  return hasil.data as unknown as Kontrak[K][1];
}

export async function jadwalOpname(outlet: string) {
  const { tanggal, baris, draf } = await rpcOpname("outlet_jadwal_opname", { outlet_id: outlet });
  const dokumen = outlet === "semua" ? null : draf[0] ?? null;
  return {
    tanggal,
    draf: dokumen,
    ...susunOpnameHariIni({ tanggal, baris: baris.map((b) => ({
      ...b, outlet_nama: labelOutlet(b.outlet_id,b.outlet_nama),
      terakhir: b.sudah_nomor ? tanggal : b.terakhir,
    })), draf: dokumen }, tanggal),
  };
}

export function rincianOpname(dok: DetailOpname) {
  const barang = new Map<string, Barang>();
  const baris: Awaited<ReturnType<typeof detail>>["baris"] = dok.baris.map((b) => {
    barang.set(b.bahan_id, {
      id: b.bahan_id, jenis: "bahan", nama: b.nama, sku: "", kategori: "",
      dasar: b.satuan_dasar, satuan: b.satuan, saldo: 0, min: null, monitor: false, bolehPilih: true,
    });
    return {
      row: { id: b.bahan_id, jenis: "bahan", catatan: b.catatan ?? "", satuan: "", qty: "", alasan: "",
        rincian: Object.fromEntries(b.satuan.map((s) => [s.nama, s.jumlah == null ? "" : formatNumber(s.jumlah)])) },
      sistem: b.stok_sistem ?? null,
      total: b.fisik,
      selisih: b.awal ? b.fisik : b.selisih_hitung ?? null,
      telat: b.telat_input ?? 0,
      jumlahDokumen: b.rujukan_telat?.length ?? 0,
      awal: b.awal ?? false,
    };
  });
  return { barang, baris };
}

export function tindakanOpname(dok: Pick<RingkasOpname,"status">, bolehUbah: boolean, bolehIsian: boolean): Aksi[] {
  if (dok.status === "Draf" && bolehUbah) return bolehIsian
    ? ["lihat","ubah","final","hapus"] : ["lihat","final","hapus"];
  if (dok.status === "Tersimpan") return bolehUbah ? ["lihat","cetak","void"] : ["lihat","cetak"];
  return ["lihat"];
}
