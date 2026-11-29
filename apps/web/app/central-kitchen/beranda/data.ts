import { db } from "@ssn/db";
import { jatuhJadwalOpname, opnameTerlewat, type JadwalOpname } from "@ssn/domain";
import { bulan, setelah, tanggal } from "../_bersama/tanggal-ck";
import { cariProduk } from "../rencana-produksi/contoh";
import { bahanRencana } from "../rencana-produksi/rencana-packing";
import { logRencana, statusLog, stokKini, ukuranPacking, type Sesi } from "../log-produksi/sesi";
import { hitungWaste, sisaBelumDikemas } from "../log-produksi/aturan";
import { total, type Nota } from "../penjualan-ke-outlet/contoh";
import { kekuranganContohBeranda, penjualanContohBeranda, rencanaContohBeranda } from "./contoh";

export type DataBeranda = {
  hari: string;
  waktu: string;
  stok: { id: string; nama: string; satuan: string | null; jenis: string; saldo: number; minimum: number | null; status: string }[];
  jadwal: { id: string; nama: string; jadwal: JadwalOpname; terakhir: string | null; nomor: string | null }[];
  telat: { id: string; jenis: string; nomor: string; tanggal: string; simpan: string; opname: string }[];
  nilaiStok: number | null;
  nilaiLalu: number | null;
  pembelian: { tanggal: string; nilai: number }[];
  naik: { id: string; nama: string; persen: number }[];
  terbuang: number | null;
};

export async function ambilBeranda() {
  // Tipe Supabase yang tersimpan di repo belum memuat RPC Beranda.
  const { data, error } = await db().rpc("ck_beranda" as never);
  if (error) throw new Error(error.message);
  return data as unknown as DataBeranda;
}

export const pendek = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
export const tanggalPendek = (iso: string) => pendek.format(tanggal(iso));
export const selisihHari = (awal: string, akhir: string) => (+tanggal(akhir) - +tanggal(awal)) / 86_400_000;
export const namaCocok = (nama: string) => nama.replace(/^\[Contoh\]\s*/i, "").trim().toLocaleLowerCase("id-ID");
export const susunOpname = (data: DataBeranda) => {
  const valid = data.jadwal.filter(({ jadwal }) => Array.isArray(jadwal.hari));
  const target = valid.filter(({ jadwal }) => jatuhJadwalOpname(jadwal, data.hari))
    .sort((a, b) => Number(a.terakhir === data.hari) - Number(b.terakhir === data.hari));
  const terlewat = valid.flatMap((baris) => {
    const jatuh = opnameTerlewat(baris.jadwal, data.hari, baris.terakhir);
    return jatuh ? [{ ...baris, jatuh }] : [];
  });
  return { target, terlewat, sudah: target.filter((b) => b.terakhir === data.hari).length };
};

export function ringkasanProduksi(sesi: Sesi, hari: string) {
  const rencana = sesi.rencana.filter((r) => !r.void && r.tanggal === hari).map((r) =>
    ({ ...r, nama: cariProduk(r.produk).nama, status: statusLog(logRencana(sesi, r.id)) }));
  const kebutuhan = bahanRencana(sesi.rencana.filter((r) => !r.void && r.tanggal >= hari && r.tanggal <= setelah(hari, 1)),
    stokKini(sesi)).flatMap((g) => g.baris);
  const kebutuhanUnik = new Map<string, typeof kebutuhan[number]>();
  for (const b of kebutuhan) {
    const lama = kebutuhanUnik.get(b.id);
    kebutuhanUnik.set(b.id, { ...b, butuh: b.butuh + (lama?.butuh ?? 0) });
  }
  const kurang = [...kebutuhanUnik.values()].map((b) => ({ ...b, kurang: b.butuh - b.stok })).filter((b) => b.kurang > 0);
  const belumDikemas = [];
  const wasteProduk = new Map<string, { nama: string; jumlah: number; standar: number; toleransi: number }>();
  const kini = { batch: 0, selesai: 0, produk: new Set<string>() };
  let batchLalu = 0;
  for (const log of sesi.logs) {
    if (log.alasanVoid || log.masak.tanggal > hari) continue;
    const p = cariProduk(log.produk);
    const packing = log.packing.filter((x) => x.tanggal <= hari).map((x) => ukuranPacking(log.produk, x));
    const sisa = sisaBelumDikemas(log.masak.hasil, packing.map((x) => Number(x.terpakai.decimal())));
    if (log.masak.tanggal < hari && !log.selesai && sisa > 0) {
      belumDikemas.push({ ...log, nama: p.nama, satuan: p.satuan, sisa });
    }
    if (log.masak.tanggal >= bulan(hari, 0)) {
      kini.batch += log.masak.batch;
      kini.selesai += Number(!!log.selesai);
      kini.produk.add(log.produk);
    } else if (log.masak.tanggal >= bulan(hari, -1)) {
      batchLalu += log.masak.batch;
    }
    if (log.masak.tanggal >= setelah(hari, -6)) {
      const hasil = hitungWaste(p.standar, log.masak.batch, log.masak.hasil,
        packing.reduce((sum, x) => sum + Number(x.gagal.decimal()), 0), p.toleransi);
      const akumulasi = wasteProduk.get(log.produk);
      wasteProduk.set(log.produk, { nama: p.nama, jumlah: hasil.total + (akumulasi?.jumlah ?? 0),
        standar: hasil.standar + (akumulasi?.standar ?? 0), toleransi: p.toleransi });
    }
  }
  const waste = [...wasteProduk].map(([id, w]) => {
    const persen = w.standar ? w.jumlah / w.standar * 100 : 0;
    return { id, nama: w.nama, persen, toleransi: w.toleransi, diAtas: persen > w.toleransi };
  }).sort((a, b) => b.persen - a.persen);
  return {
    rencana: [...rencana, ...rencanaContohBeranda(hari)
      .filter((b) => !rencana.some((r) => r.nama === b.nama)).slice(0, Math.max(0, 6 - rencana.length))],
    kurang: [...kurang, ...kekuranganContohBeranda.slice(0, Math.max(0, 6 - kurang.length))],
    belumDikemas, kini, batchLalu, waste,
  };
}

export type TitikGrafik = { tanggal: string; pembelian: number; penjualan: number };
export function seriPenjualan(hari: string, pembelian: DataBeranda["pembelian"], nota: readonly Nota[]) {
  const beli = new Map(pembelian.map(({ tanggal, nilai }) => [tanggal, nilai]));
  const jual = new Map<string, number>();
  for (const n of nota) {
    if (n.status === "Final") jual.set(n.tanggal, (jual.get(n.tanggal) ?? 0) + total(n));
  }
  return penjualanContohBeranda(hari).map(({ tanggal, nilai }): TitikGrafik =>
    ({ tanggal, pembelian: beli.get(tanggal) ?? 0, penjualan: nilai + (jual.get(tanggal) ?? 0) }));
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
