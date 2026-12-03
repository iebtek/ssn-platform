import type { Rencana } from "./sesi";

export const urutStatusProduksi = ["Dimasak", "Dipacking", "Belum dicatat", "Selesai"] as const;
export type StatusProduksi = typeof urutStatusProduksi[number];

type LogHarian = {
  id: string; nomor: string; produk: string; rencanaId?: string; batch: number;
  status: Exclude<StatusProduksi, "Belum dicatat"> | "Void"; bisaPacking: boolean;
};

export type AksiProduksi =
  | { jenis: "masak"; rencana: Rencana }
  | { jenis: "packing" | "lihat"; id: string; nomor: string };

export type BarisProduksi = {
  id: string; nama: string; dicatat: number; target: number | null; status: StatusProduksi; nomor?: string; aksi: AksiProduksi;
};

export function susunProduksiHariIni(rencana: Rencana[], logs: LogHarian[], nama: (id: string) => string) {
  const batch = { Selesai: 0, Dipacking: 0, Dimasak: 0, "Belum dicatat": 0 };
  const perRencana = new Map(rencana.filter((r) => !r.void && r.batch > (r.batchVoid ?? 0)).map((r) => [r.id, r]));
  const kelompok = new Map<string, LogHarian[]>();
  const luar = new Map<string, LogHarian[]>();
  let jumlahLuar = 0;
  for (const log of logs) {
    if (log.status === "Void") continue;
    const terkait = !!log.rencanaId && perRencana.has(log.rencanaId);
    const wadah = terkait ? kelompok : luar;
    const kunci = terkait ? log.rencanaId! : log.produk;
    const isi = wadah.get(kunci) ?? [];
    isi.push(log);
    wadah.set(kunci, isi);
    if (terkait) batch[log.status] += log.batch;
    else jumlahLuar += 1;
  }

  function baris(id: string, produk: string, isi: LogHarian[], r?: Rencana): BarisProduksi {
    const target = r ? r.batch - (r.batchVoid ?? 0) : null;
    const dicatat = isi.reduce((total, log) => total + log.batch, 0);
    const urut = [...isi].sort((a, b) => urutStatusProduksi.indexOf(a.status as StatusProduksi)
      - urutStatusProduksi.indexOf(b.status as StatusProduksi) || a.nomor.localeCompare(b.nomor));
    const status = (urut[0]?.status ?? "Belum dicatat") as StatusProduksi;
    const belum = r && target !== null && target > dicatat;
    const logPacking = urut.find((log) => log.bisaPacking);
    const log = logPacking ?? urut[0];
    const aksi: AksiProduksi = belum
      ? { jenis: "masak", rencana: { ...r, sisaBatch: target - dicatat } }
      : { jenis: logPacking ? "packing" : "lihat", id: log.id, nomor: log.nomor };
    return { id, nama: nama(produk), dicatat, target, status, nomor: urut[0]?.nomor, aksi };
  }
  const barisHarian = [
    ...[...perRencana.values()].map((r) => baris(r.id, r.produk, kelompok.get(r.id) ?? [], r)),
    ...[...luar].map(([produk, isi]) => baris(produk, produk, isi)),
  ].sort((a, b) => urutStatusProduksi.indexOf(a.status) - urutStatusProduksi.indexOf(b.status));
  const total = [...perRencana.values()].reduce((n, r) => n + r.batch - (r.batchVoid ?? 0), 0);
  const dicatat = batch.Selesai + batch.Dipacking + batch.Dimasak;
  batch["Belum dicatat"] = Math.max(0, total - dicatat);
  return { batch, total, dicatat, jumlahLuar, baris: barisHarian };
}
