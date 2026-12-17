import { pesanGalatCK } from "@ssn/db";

const aturan = new Set([
  "Pilih Faktur yang ingin dibayar.",
  "Pilih Faktur yang berbeda dan ingin dibayar.",
  "Tanggal bayar wajib diisi dan tidak boleh setelah hari ini.",
  "Metode bayar tidak valid.",
  "Pilih akun sumber yang diizinkan.",
  "Hanya Faktur Siap dibayar yang dapat dibayar.",
  "Pilih Faktur dari satu supplier.",
  "Faktur tidak ditemukan.",
  "Total Faktur sudah berubah. Muat ulang sebelum membayar.",
  "Unggah bukti bayar terlebih dahulu.",
  "Bukti bayar sudah dipakai.",
  "Daftar metode pembayaran tidak valid.",
  "Metode pembayaran tidak valid.",
  "Pilih jenis metode pembayaran.",
  "Pilih jenis metode pembayaran yang belum ada.",
  "Metode pembayaran sudah berubah. Muat ulang sebelum menyimpan.",
  "Isi penyedia, nomor, dan atas nama untuk Transfer.",
  "Unggah foto QRIS terlebih dahulu.",
  "Pengaturan Wallet tidak valid.",
  "Akun Wallet tidak dikenal.",
  "Token Wallet belum valid.",
  "Sambungkan Wallet untuk mencoba lagi.",
  "Pembayaran ini tidak perlu dikirim ulang.",
  "Pilih kategori yang masih tersedia di Wallet.",
  "Gunakan akun dan kategori catatan yang sudah tercatat di Wallet.",
  "Supplier sudah tidak aktif.",
  "Pilih akun outlet yang tersedia dan terpisah dari akun supplier.",
  "Tiap outlet harus memakai akun Wallet yang berbeda.",
  "Biaya admin tidak valid.",
  "Pembayaran tidak ditemukan.",
  "Pembayaran ini sudah dibatalkan atau tidak ditemukan.",
  "Pembayaran sudah berubah. Muat ulang.",
  "Tindakan tidak tersedia untuk pembayaran ini.",
  "Isi alasan pembatalan (maksimal 500 karakter).",
  "Kiriman Wallet sedang dikerjakan. Coba lagi sebentar.",
]);
const kodeCK = new Set(["AKSES_DITOLAK", "TELEPON_WAJIB", "SUPPLIER_KEMBAR", "TIDAK_DITEMUKAN"]);

export function galatFinance(operasi: string, sebab: unknown, bawaan: string) {
  if (sebab && typeof sebab === "object" && "message" in sebab && typeof sebab.message === "string") {
    if (kodeCK.has(sebab.message)) return pesanGalatCK({ message: sebab.message });
    if ("code" in sebab && sebab.code === "P0001" && aturan.has(sebab.message)) return sebab.message;
  }
  const kode = sebab && typeof sebab === "object" && "code" in sebab && typeof sebab.code === "string" &&
    /^[A-Z0-9]{5,8}$/.test(sebab.code) ? sebab.code : undefined;
  console.warn("[Finance]", operasi, kode ?? "gagal");
  return bawaan;
}
