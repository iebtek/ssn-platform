import { db } from "@ssn/db";
import { susunOpnameHariIni, type DataOpnameHariIni, type JadwalOpname, type tahapTampilanLog } from "@ssn/domain";
import { setelah, tanggal } from "../_bersama/tanggal-ck";

export type ProduksiBeranda = {
  rencana: { id: string; nomor: string; nama: string; batch: number; status: Parameters<typeof tahapTampilanLog>[0]; bisaDikemas?: boolean }[];
  kurang: { id: string; nama: string; satuan: string | null; butuh: number; stok: number; kurang: number }[];
  belumDikemas: { id: string; nomor: string; nama: string; satuan: string; tanggal: string; sisa: number }[];
  kini: { batch: number; selesai: number; produk: number };
  batchLalu: number;
  waste: { id: string; nama: string; persen: number; toleransi: number; diAtas: boolean }[];
};
export const produksiKosong: ProduksiBeranda = {
  rencana: [], kurang: [], belumDikemas: [], kini: { batch: 0, selesai: 0, produk: 0 }, batchLalu: 0, waste: [],
};

export type DataBeranda = {
  hari: string;
  waktu: string;
  stok: { id: string; nama: string; satuan: string | null; jenis: string; saldo: number; minimum: number | null; status: string }[];
  jadwal: { id: string; nama: string; jadwal: JadwalOpname; terakhir: string | null; nomor: string | null }[];
  opname?: DataOpnameHariIni;
  telat: { id: string; jenis: string; nomor: string; tanggal: string; simpan: string; opname: string }[];
  nilaiStok: number | null;
  nilaiLalu: number | null;
  produksi: ProduksiBeranda;
  penjualan: { tanggal: string; nilai: number }[];
  pembelian: { tanggal: string; nilai: number }[];
  naik: { id: string; nama: string; persen: number }[];
  terbuang: number | null;
};

export async function ambilBeranda() {
  const { data, error } = await db().rpc("ck_beranda");
  if (error) throw new Error(error.message);
  return data as unknown as DataBeranda;
}

export const pendek = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
export const tanggalPendek = (iso: string) => pendek.format(tanggal(iso));
export const selisihHari = (awal: string, akhir: string) => (+tanggal(akhir) - +tanggal(awal)) / 86_400_000;
export const susunOpname = (data: DataBeranda) => {
  const jadwalLama = data.jadwal ?? [];
  const hasil = susunOpnameHariIni(data.opname ?? {
    tanggal: data.hari,
    draf: null,
    baris: jadwalLama.map(({ id, nama, jadwal, terakhir }) => ({
      jenis_item: "bahan", item_id: id, nama, kategori: null, jadwal, terakhir, draf_nomor: null,
    })),
  }, data.hari);
  const nomorLama = new Map(jadwalLama.map(({ id, nomor }) => [id, nomor]));
  const tampilan = hasil.baris.map((baris) => ({
    ...baris, id: baris.item_id, nama: baris.jenis_item === "produk" ? baris.nama + " · Belum dikemas" : baris.nama,
    nomor: nomorLama.get(baris.item_id),
  }));
  const target = tampilan.filter((baris) => !baris.jadwalTerlewat);
  const terlewat = tampilan.flatMap((baris) => baris.jadwalTerlewat ? [{ ...baris, jatuh: baris.jadwalTerlewat }] : []);
  const produk = target.filter((baris) => baris.jenis_item === "produk").length;
  return { target, terlewat, hitung: hasil.hitung, produk, bahan: target.length - produk };
};

export type TitikGrafik = { tanggal: string; pembelian: number; penjualan: number };
export function seriPenjualan(hari: string, pembelian: DataBeranda["pembelian"], penjualan: DataBeranda["penjualan"]) {
  const beli = new Map(pembelian.map(({ tanggal, nilai }) => [tanggal, nilai]));
  const jual = new Map(penjualan.map(({ tanggal, nilai }) => [tanggal, nilai]));
  return Array.from({ length: 90 }, (_, i): TitikGrafik => {
    const tanggal = setelah(hari, i - 89);
    return { tanggal, pembelian: beli.get(tanggal) ?? 0, penjualan: jual.get(tanggal) ?? 0 };
  });
}

export function ringkasMingguan(titik: readonly TitikGrafik[]) {
  const hasil: TitikGrafik[] = [];
  for (let i = 0; i < titik.length; i += 7) {
    const pekan = titik.slice(i, i + 7);
    hasil.push(pekan.reduce((sum, t) => ({ ...sum,
      pembelian: sum.pembelian + t.pembelian, penjualan: sum.penjualan + t.penjualan,
    }), { tanggal: pekan[0].tanggal, pembelian: 0, penjualan: 0 }));
  }
  return hasil;
}
