import { setelah, bulan } from "../_bersama/tanggal-ck";
const produk = [
  { nama: "[Contoh] Bumbu Kencur", standar: 25_000, satuan: "g" },
  { nama: "[Contoh] Adonan Wonton", standar: 24_000, satuan: "g" },
  { nama: "[Contoh] Wonton", standar: 400, satuan: "pcs" },
];

export type Log = ReturnType<typeof logContoh>[number];

export function logContoh(hari: string) {
  const awal = bulan(hari, 0);
  return Array.from({ length: 13 }, (_, i) => {
    const item = produk[i % 3];
    const utama = i === 0;
    const hasil = utama ? 25_875 : i === 2 ? null : i === 1 ? 23_760 : item.standar;
    return {
      id: "LP-CONTOH-" + String(i + 1).padStart(3, "0"),
      tanggal: setelah(awal, 26 - i), item, hasil, batch: 1, versi: 1,
      status: ["QC", "Selesai", "Olah", "Packing", "Menunggu"][i % 5],
      dokumen: i === 2 ? "Draf" : i === 3 ? "Void" : "Tersimpan",
      qc: utama ? "Tidak Lolos · 20 pack" : i === 2 ? "—" : "Lolos",
      qcOlah: i === 2 ? "—" : "Lolos", dibuat: i === 2 ? "Inventory" : "Manager",
      catatan: utama ? "[Contoh] Kemasan yang tidak lolos dipisahkan setelah pemeriksaan packing." : "",
      baseline: utama ? 25_875 : item.standar, sumberBaseline: utama ? "Real awal" : "Standar",
      packing: utama ? [
        { tanggal: setelah(awal, 26), jumlah: 58, status: "Packing", qc: "Lolos" },
        { tanggal: setelah(awal, 27), jumlah: 45, status: "QC", qc: "Tidak Lolos · 20 pack" },
      ] : [],
    };
  });
}
