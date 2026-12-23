import { galatKoneksiCK } from "./permintaan";

const pesan: Record<string, string> = {
  TELEPON_WAJIB: "Isi telepon supplier.",
  NAMA_BAHAN_KEMBAR: "Nama bahan memiliki lebih dari satu pemakai.",
  NAMA_PRODUK_KEMBAR: "Nama produk memiliki lebih dari satu pemakai.",
  BAHAN_SUDAH_BERTRANSAKSI: "Bahan sudah memiliki transaksi. Perubahan impor dibatalkan.",
  PRODUK_SUDAH_BERTRANSAKSI: "Produk sudah memiliki transaksi. Perubahan impor dibatalkan.",
  INDUK_TIDAK_VALID: "Periksa produk induk untuk kemasan ulang.",
  FORMAT_IMPOR: "Format data impor tidak sesuai.",
  NAMA_WAJIB: "Isi nama pada data induk.",
  AKSES_DITOLAK: "Peranmu belum memiliki akses ke data ini.",
  TIDAK_DITEMUKAN: "Data tidak ditemukan. Muat ulang daftar.",
  BARANG_TIDAK_AKTIF: "Pilih barang yang masih aktif.",
  SUPPLIER_TIDAK_AKTIF: "Pilih supplier yang masih aktif.",
  PO_TIDAK_AKTIF: "PO ini sudah tidak bisa menerima barang.",
  SKU_KEMBAR: "SKU sudah dipakai barang atau satuan lain.",
  SUPPLIER_KEMBAR: "Nama supplier sudah dipakai.",
  KATEGORI_TIDAK_VALID: "Pilih kategori bahan yang tersedia.",
  SATUAN_TIDAK_VALID: "Periksa nama, urutan, dan konversi satuan.",
  SATUAN_DASAR_TERKUNCI: "Satuan dasar sudah terkunci sejak bahan dibuat.",
  MASIH_DIPAKAI: "Data masih dipakai dalam transaksi.",
  "Draf pernah ditolak. Riwayat penolakan harus disimpan.": "Draf pernah ditolak. Riwayat penolakan harus disimpan.",
  DOKUMEN_TERKUNCI: "Hanya draf yang bisa disunting.",
  DOKUMEN_TIDAK_AKTIF: "Dokumen sudah tidak aktif.",
  BARIS_WAJIB: "Tambahkan setidaknya satu baris barang.",
  BARANG_KEMBAR: "Barang yang sama tercatat dua kali.",
  BARIS_PO_TIDAK_VALID: "Pilih barang dan satuan dari PO terkait.",
  MELEBIHI_SISA: "Jumlah diterima melebihi sisa PO.",
  ALASAN_VOID_WAJIB: "Isi alasan pembatalan dokumen.",
  ALASAN_WAJIB: "Isi alasan barang terbuang.",
  HARGA_WAJIB: "Isi harga barang.",
  JUMLAH_WAJIB: "Isi jumlah barang.",
  JUMLAH_TIDAK_VALID: "Periksa jumlah dan ketelitian satuannya.",
  STOK_MINUS: "Transaksi ini akan membuat stok minus.",
  KARTU_HANYA_TAMBAH: "Catatan kartu stok yang tersimpan tidak bisa diubah.",
  PERIODE_TERBALIK: "Tanggal akhir harus sama atau sesudah tanggal awal.",
};

// Galat yang ditangani langsung oleh layar, di luar pesan bersama.
const pesanLayar = new Set([
  "FOTO_TERBUANG_WAJIB",
  "VOID_HANYA_FINAL",
  "Nama lebih dari 30 karakter",
  "NOMOR_SUPPLIER_TERLALU_PANJANG",
  "JENIS_TIDAK_VALID",
  "Angka harus nol atau positif.",
  "Isi satuan harus positif.",
  "Jumlah dasar maksimal tiga desimal.",
  "Jumlah dokumen final harus positif.",
  "Jumlah wajib untuk harga dari nominal.",
  "Satuan belum terdaftar.",
]);

export function pesanGalatDikenalCK(pesanGalat: unknown) {
  return typeof pesanGalat === "string" &&
    (Object.hasOwn(pesan, pesanGalat) || pesanLayar.has(pesanGalat));
}

function detailMinus(data: unknown): string[] {
  if (Array.isArray(data)) return data.flatMap(detailMinus);
  if (!data || typeof data !== "object") return [];
  if ("galat" in data) return detailMinus(data.galat);
  if (!("document" in data && "item" in data && "available" in data && "requested" in data && "base" in data))
    return [];
  const format = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });
  function qty(value: unknown) {
    return format.format(Number(value));
  }
  const padanan =
    "unit" in data && data.unit !== data.base && "availableInUnit" in data && "requestedInUnit" in data
      ? ` (tersedia ${qty(data.availableInUnit)} ${data.unit}, diminta ${qty(data.requestedInUnit)} ${data.unit})`
      : "";
  return [
    `${data.document} · ${data.item} tersedia ${qty(data.available)} ${data.base}, diminta ${qty(data.requested)} ${data.base}${padanan}.`,
  ];
}

export function pesanGalatCK(error: { message: string; details?: string }) {
  if (error.message.includes(galatKoneksiCK)) return galatKoneksiCK;
  const teks = pesan[error.message] ?? "Permintaan gagal. Muat ulang data dan coba lagi.";
  if (!error.details) return teks;
  try {
    const detail = JSON.parse(error.details);
    if (error.message === "SKU_KEMBAR" && typeof detail?.bahan === "string")
      return teks + " Pemakai: " + detail.bahan + (detail.satuan ? " · " + detail.satuan : "") + ".";
    return error.message === "STOK_MINUS" ? [teks, ...detailMinus(detail)].join(" ") : teks;
  } catch {
    return teks;
  }
}
