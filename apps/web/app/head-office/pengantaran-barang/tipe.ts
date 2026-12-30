import type { BarangLogistik } from "../checkpoint/popup";

export type RiwayatAmbil = {
  pelaku: string | null;
  nama_pelaku: string | null;
  peran_pelaku: string | null;
  waktu: string;
  aksi: string;
  keputusan: string | null;
  tanggal_lama: string | null;
  tanggal_baru: string | null;
  laporan_lama: Record<string, unknown> | null;
};

export type TugasAmbil = {
  id: string;
  faktur_id: string | null;
  po_id: string | null;
  po_outlet_id?: string | null;
  kirim_mutasi_id?: string | null;
  nomor: string;
  jenis: string;
  tanggal: string | null;
  mode: string;
  tertunda_dari: string | null;
  versi_alur: number;
  boleh_jadwal_ulang: boolean;
  tujuan: string;
  antar_ke: string;
  alamat: string | null;
  catatan: string;
  supplier: string | null;
  status: string;
  status_sistem: string;
  barang: BarangLogistik[];
  boleh_koreksi: boolean;
  boleh_lapor: boolean;
  boleh_lapor_gagal: boolean;
  boleh_serah: boolean;
  boleh_konfirmasi: boolean;
  hasil: string | null;
  alasan: string | null;
  keterangan: string | null;
  dilaporkan_oleh: string | null;
  nama_lapor: string | null;
  peran_lapor: string | null;
  dilaporkan_pada: string | null;
  di_luar_jadwal: boolean;
  foto: string | null;
  lintang: number | null;
  bujur: number | null;
  alasan_koreksi: string | null;
  alasan_lokasi: string | null;
  checkpoint_id: string | null;
  foto_serah: string | null;
  lintang_serah: number | null;
  bujur_serah: number | null;
  alasan_lokasi_serah: string | null;
  keterangan_serah: string | null;
  diserahkan_oleh: string | null;
  nama_serah: string | null;
  peran_serah: string | null;
  diserahkan_pada: string | null;
  alasan_belum_serah: string | null;
  tanpa_bukti_serah: boolean;
  perlu_dicek: boolean;
  riwayat: RiwayatAmbil[];
  boleh_batal?: boolean;
  foto_titipan?: string | null;
  alasan_batal?: string | null;
  nota_void?: boolean;
};

export type DaftarPengantaran = {
  hari_ini: string;
  peran: string;
  akun_id: string;
  koreksi: boolean;
  lapor: boolean;
  konfirmasi: boolean;
  daftar: TugasAmbil[];
};

export type ModeTugas = "ambil" | "gagal" | "serah" | "konfirmasi" | "koreksi" | "batal" | "rincian";

export const statusTerbuka = [
  "Menunggu",
  "Tertunda",
  "Terlewat",
  "Perlu atur ulang",
  "Menunggu konfirmasi",
  "Dalam perjalanan",
  "Tidak terambil",
  "Dikecualikan",
  "Dibatalkan",
] as const;

// Tugas selesai tidak tampil. PO, Mutasi, Titipan, dan CK tetap tampil sampai selesai;
// Faktur lama hanya yang dibawa, bertanggal hari ini, atau lewat tanggal tanpa laporan (BUG-83).
export const tampilDiCatat = (tugas: TugasAmbil, hariIni: string) =>
  !["Terambil", "Diserahkan"].includes(tugas.status) && (tugas.status !== "Dibatalkan" || tugas.boleh_lapor) && (
    !!(tugas.po_id || tugas.po_outlet_id || tugas.kirim_mutasi_id) || tugas.jenis === "Mutasi" || tugas.jenis === "Titipan" || tugas.jenis === "CK" ||
    tugas.status === "Dalam perjalanan" ||
    tugas.tanggal === hariIni ||
    (!!hariIni && !!tugas.tanggal && tugas.tanggal < hariIni && !tugas.hasil && tugas.boleh_lapor));

export const namaTujuanTugas = (tugas: TugasAmbil) =>
  tugas.tujuan === "lain" ? (tugas.alamat ? "Alamat lain · " + tugas.alamat : "Alamat lain") : tugas.antar_ke;

export const labelTujuanFilter = (tugas: TugasAmbil) =>
  tugas.tujuan === "lain" ? "Alamat lain" : tugas.antar_ke;
