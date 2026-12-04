export type BarisNota = {
  nama: string;
  satuan: string;
  jumlah: number | null;
  harga: number | null;
  subtotal: number | null;
};
export type HasilNota = { baris: BarisNota[]; total: number | null; yakin: number | null };
export type BarisFakturNota = {
  id: string;
  nama: string;
  satuan: string;
  jumlah: number;
  harga: number | null;
};

const normal = (s: string) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
function kunci(nama: string, satuan: string) {
  const unit = normal(satuan);
  return JSON.stringify([normal(nama), unit === "kilogram" ? "kg" : unit === "gram" ? "g" : unit]);
}

export function cocokkanNota(faktur: readonly BarisFakturNota[], nota: HasilNota | null) {
  const grup = new Map<string, BarisNota[]>();
  for (const item of nota?.baris ?? []) {
    const key = kunci(item.nama, item.satuan);
    const baris = grup.get(key) ?? [];
    baris.push(item);
    grup.set(key, baris);
  }
  const baris = faktur.filter((f) => f.jumlah > 0).map((f) => {
    const items = grup.get(kunci(f.nama, f.satuan)) ?? [];
    let jumlah = 0;
    let subtotal = 0;
    const lengkap = items.length > 0 && items.every((item) => {
      if (item.jumlah === null || item.harga === null || !(item.jumlah > 0) || !(item.harga >= 0)) return false;
      jumlah += Math.round(item.jumlah * 1000);
      subtotal += Math.round(item.jumlah * item.harga * 1e6);
      return true;
    });
    const jumlahNota = lengkap ? jumlah / 1000 : null;
    const satuHarga = items.every((item) => item.harga === items[0]?.harga);
    const hargaNota = !lengkap || jumlah === 0 ? null
      : satuHarga ? items[0].harga : Math.round(subtotal / jumlah) / 1000;
    return { id: f.id, jumlahNota, hargaNota, tidakTerbaca: hargaNota === null,
      hargaBeda: hargaNota !== null && items.some((item) => item.harga !== f.harga),
      jumlahBeda: jumlahNota !== null && jumlahNota !== f.jumlah };
  });
  const alasan = baris.some((b) => b.tidakTerbaca) ? "Nota belum terbaca"
    : baris.some((b) => b.hargaBeda) ? "Harga beda"
    : baris.some((b) => b.jumlahBeda) ? "Jumlah beda" : null;
  return { baris, alasan, status: alasan !== null || !nota ? "perlu_cek" : "siap_bayar" };
}
