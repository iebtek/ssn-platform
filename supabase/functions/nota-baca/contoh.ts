import type { HasilNota } from "../../../packages/domain/src/nota.ts";

export const notaContoh: HasilNota = {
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
