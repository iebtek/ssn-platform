import { alamatPembayaranSupplier } from "../gaya/workspaces";

const filterLaporan = ["nomor", "mulai", "sampai", "halaman", "supplier", "metode", "wallet"];

export function kueriLaporanPembayaran(asal: URLSearchParams) {
  const params = new URLSearchParams();
  for (const [nama, nilai] of asal) {
    if (filterLaporan.includes(nama)) params.append(nama, nilai);
  }
  return params;
}

export function alamatLaporanPembayaran(asal = new URLSearchParams()) {
  const params = kueriLaporanPembayaran(asal);
  params.set("tab", "laporan");
  return alamatPembayaranSupplier + "?" + params;
}
