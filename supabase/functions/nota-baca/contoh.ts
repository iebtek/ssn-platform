import type { BarisFakturNota, HasilNota } from "./nota.ts";

export function contohDariFaktur(faktur: readonly BarisFakturNota[]): HasilNota {
  const baris = faktur.filter((b) => b.jumlah > 0).map(({ nama, satuan, jumlah, harga }, index) => {
    const hargaNota = index === 0 ? Math.max(1, (harga ?? 0) * 1.125) : harga ?? 0;
    return { nama, satuan, jumlah, harga: hargaNota, subtotal: hargaNota * jumlah };
  });
  return { baris, total: baris.reduce((total, b) => total + b.subtotal, 0), yakin: 1 };
}

export const contohPratinjau: HasilNota = {
  total: 679000,
  yakin: 1,
  baris: [
    { nama: "Kencur", jumlah: 5, satuan: "kg", harga: 45000, subtotal: 225000 },
    { nama: "Lengkuas", jumlah: 3, satuan: "kg", harga: 18000, subtotal: 54000 },
    { nama: "Daun Jeruk", jumlah: 0.5, satuan: "kg", harga: 60000, subtotal: 30000 },
    { nama: "Cabai Merah", jumlah: 4, satuan: "kg", harga: 55000, subtotal: 220000 },
    { nama: "Bawang Merah", jumlah: 3, satuan: "kg", harga: 38000, subtotal: 114000 },
    { nama: "Tomat", jumlah: 3, satuan: "kg", harga: 12000, subtotal: 36000 },
  ],
};
