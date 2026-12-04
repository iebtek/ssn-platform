export type TargetKomunikasi = { jenis: "semua" | "outlet" | "jabatan"; sasaran: readonly string[] };

export function penerimaBroadcast<T extends { id: string; outletId: string; jabatan: string; tanggalKeluar?: string | null }>(
  karyawan: readonly T[], target: TargetKomunikasi, hari: string,
) {
  return karyawan.filter(({ tanggalKeluar, outletId, jabatan }) =>
    (!tanggalKeluar || tanggalKeluar > hari) && (target.jenis === "semua" ||
      target.sasaran.includes(target.jenis === "outlet" ? outletId : jabatan)));
}

export function statusBroadcast(wajib: boolean, konfirmasi: number, total: number) {
  if (!wajib) return "Terkirim";
  return konfirmasi === total ? "Sudah konfirmasi" : "Belum konfirmasi";
}

export type BlokDokumen =
  | { jenis: "judul"; tingkat: 1 | 2 | 3; teks: string }
  | { jenis: "paragraf"; teks: string }
  | { jenis: "daftar"; butir: string[] }
  | { jenis: "tabel"; baris: string[][] }
  | { jenis: "gambar"; berkas: string; alt: string };

type KolomSPK = "nama" | "jabatan" | "outlet" | "tgl_mulai" | "id";

export function isiTemplateSPK(template: readonly BlokDokumen[], data: Record<KolomSPK, string>) {
  const isi = (teks: string) => teks.replace(/\{\{(nama|jabatan|outlet|tgl_mulai|id)\}\}/g, (_, kolom: KolomSPK) => data[kolom]);
  return template.map((blok): BlokDokumen => {
    switch (blok.jenis) {
      case "daftar": return { ...blok, butir: blok.butir.map(isi) };
      case "tabel": return { ...blok, baris: blok.baris.map((baris) => baris.map(isi)) };
      case "gambar": return { ...blok, alt: isi(blok.alt) };
      default: return { ...blok, teks: isi(blok.teks) };
    }
  });
}
