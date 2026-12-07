import { wilayah } from "#domain/karyawan-wilayah";

export const ukuranSeragam = ["S", "M", "L", "XL", "XXL"];
export const labelValidasi = {
  nik: "NIK harus tepat 16 angka.",
  telepon: "Nomor HP harus diawali 08 dan berisi 10–13 angka.",
  kode_pos: "Kode pos harus tepat 5 angka.",
  tempat_lahir: "Tempat lahir hanya boleh berisi huruf, spasi, titik, dan tanda hubung.",
  tanggal_lahir: "Umur harus 17–60 tahun.",
  tanggal_tercatat: "Tanggal bergabung maksimal 30 hari ke depan.",
  alamat: "Alamat minimal 10 karakter.",
  ukuran_seragam: "Pilih ukuran seragam S, M, L, XL, atau XXL.",
  provinsi: "Pilih provinsi dari daftar.",
  kota: "Pilih kota/kabupaten yang sesuai dengan provinsi.",
  bank: "Nama bank atau e-wallet hanya boleh berisi huruf dan spasi.",
  nomor_rekening: "Nomor rekening atau e-wallet hanya boleh berisi angka.",
} as const;

export function normalisasiHp(teks: string) {
  return teks.trim().replace(/^\+?628/, "08");
}
export function hariWib() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function tanggalValid(teks: string) {
  const waktu = new Date(teks + "T00:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(teks) && Number.isFinite(+waktu) && waktu.toISOString().slice(0,10) === teks;
}
export function validasiDataKaryawan(isi: Record<string, unknown>, hari = hariWib(), parsial = true) {
  const teks = (k: string) => typeof isi[k] === "string" ? String(isi[k]).trim() : "";
  const umur = Number(hari.slice(0,4)) - Number(teks("tanggal_lahir").slice(0,4)) -
    Number(hari.slice(5) < teks("tanggal_lahir").slice(5));
  const batas = new Date(Date.parse(hari + "T00:00:00Z") + 30 * 86_400_000).toISOString().slice(0,10);
  const lulus = {
    nik: /^\d{16}$/.test(teks("nik")), telepon: /^08\d{8,11}$/.test(normalisasiHp(teks("telepon"))),
    kode_pos: /^\d{5}$/.test(teks("kode_pos")), tempat_lahir: /^[\p{L} .-]+$/u.test(teks("tempat_lahir")) && /\p{L}/u.test(teks("tempat_lahir")),
    tanggal_lahir: tanggalValid(teks("tanggal_lahir")) && umur >= 17 && umur <= 60,
    tanggal_tercatat: tanggalValid(teks("tanggal_tercatat")) && teks("tanggal_tercatat") <= batas,
    alamat: [...teks("alamat")].length >= 10, ukuran_seragam: ukuranSeragam.includes(teks("ukuran_seragam")),
    provinsi: Object.hasOwn(wilayah, teks("provinsi")), kota: !!wilayah[teks("provinsi")]?.includes(teks("kota")),
    bank: /^[\p{L} ]+$/u.test(teks("bank")), nomor_rekening: /^\d+$/.test(teks("nomor_rekening")),
  };
  return Object.fromEntries((Object.keys(lulus) as (keyof typeof lulus)[]).flatMap((k) =>
    !lulus[k] && (!parsial || Object.hasOwn(isi,k) || (k === "kota" && Object.hasOwn(isi,"provinsi"))) ? [[k,labelValidasi[k]]] : []));
}
