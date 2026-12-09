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

export const kolomSPK = ["nama", "id", "jabatan", "outlet", "tgl_mulai", "no_ktp", "tempat_lahir",
  "tanggal_lahir", "alamat", "tgl_surat"] as const;
export type KolomSPK = typeof kolomSPK[number];
const polaKolom = /\{\{([^{}]+)\}\}/g;

export function kolomSPKTidakDikenal(template: readonly BlokDokumen[]) {
  return [...new Set(Array.from(JSON.stringify(template).matchAll(polaKolom), ([, kunci]) => kunci)
    .filter((kunci) => !kolomSPK.includes(kunci as KolomSPK)))];
}

export function tanggalIsiSPK(iso: string) {
  const [tahun, bulan, hari] = iso.split("-");
  const nama = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][Number(bulan) - 1];
  return nama && hari ? Number(hari) + " " + nama + " " + tahun : iso;
}

export function isiTemplateSPK(template: readonly BlokDokumen[], data: Record<KolomSPK, string>) {
  const isi = (teks: string) => teks.replace(polaKolom, (asal, kolom: KolomSPK) => kolomSPK.includes(kolom) ? data[kolom] ?? asal : asal);
  return template.map((blok): BlokDokumen => {
    switch (blok.jenis) {
      case "daftar": return { ...blok, butir: blok.butir.map(isi) };
      case "tabel": return { ...blok, baris: blok.baris.map((baris) => baris.map(isi)) };
      case "gambar": return { ...blok, alt: isi(blok.alt) };
      default: return { ...blok, teks: isi(blok.teks) };
    }
  });
}

// Pesan dan judul sumber bisa tampil kembali di status sinkron.
export type DokumenGagalSinkron = { nama: string; galat: string };
export function teksSinkronAman(nilai: unknown, bawaan = "Permintaan belum berhasil. Coba lagi.") {
  if (typeof nilai !== "string" || !nilai.trim()) return bawaan;
  return nilai
    .replace(/(?:\b[a-z][a-z0-9+.-]*:\/\/|\/\/|\bwww\.)[^\s<>"']+/gi, "[tautan disembunyikan]")
    .replace(/\/(?:storage\/v1\/object|auth\/v1|rest\/v1)\/[^\s<>"']+/gi, "[alamat disembunyikan]")
    .replace(/\bBearer\s+[^\s,;]+/gi, "[rahasia disembunyikan]")
    .replace(/\b(?:(?:access|refresh|service_role|api)[_-])?(?:token|key|signature|password|secret|authorization|apikey)["\x27]?\s*[:=]\s*["\x27]?[^\s,;"\x27]+/gi, "[rahasia disembunyikan]")
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, "[rahasia disembunyikan]")
    .trim();
}
