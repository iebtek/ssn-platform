"use client";

import { useSyncExternalStore } from "react";
import { hitungMutasiLog, hitungPacking, koreksiMutasiLog, parseNonNegativeNumber, saldoMutasiLog, statusQCLog, statusTahapLog, voidMutasiLog, type MutasiLog } from "@ssn/domain";
import { hariIni, setelah } from "../_bersama/tanggal-ck";
import { bahan, cariProduk, type Bahan } from "./contoh";
import { packingLog, resepLog } from "./input-log";

export { hariIni };
export const tanggalID = (iso: string) => new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
}).format(new Date(iso + "T00:00:00Z"));

export type Rencana = { id: string; kepalaId?: string; versiId?: string; sisa?: number; pelakuVoid?: string; waktuVoid?: string; tanggal: string; produk: string; batch: number; pic: string; prioritas: string; nomorLog?: string; packing?: Record<string, number>; dibuatOleh?: string; void?: boolean; alasanVoid?: string };
export type LogMasak = { tanggal: string; batch: number; hasil: number; pic: string; catatan: string; timbang: Record<string, number>; sebelum?: Record<string, number>; sampingan?: { barang: string; jumlah: number }[]; harga?: Record<string, number> };
export type KemasanDipacking = { id: string; jumlah: number; gagal: number; modal?: number };
export type Packing = { id?: string; qcId?: string; qcNomor?: string; tanggal: string; pic: string; baris: KemasanDipacking[]; dibuang: number; catatan: string; fotoQC?: string[] };
export type Log = {
  id: string; nomor?: string; versiId?: string; tahap?: "Dimasak" | "Dipacking" | "Selesai" | "Void"; qc?: string; lebih?: number; sisa?: number; modal?: number | null; rencanaId?: string; produk: string; masak: LogMasak; packing: Packing[];
  pencatat: string; masakAwal?: LogMasak; selesai?: boolean; alasanVoid?: string; catatanSelesai?: string;
};
export type Sesi = { rencana: Rencana[]; logs: Log[] };
const kosong: Sesi = { rencana: [], logs: [] };
let sesi: Sesi | undefined;
const pendengar = new Set<() => void>();
const nomor = new Map<string, number>();
export function idBaru(awalan: "RP" | "LP", tanggal: string) {
  const prefix = awalan + "-" + tanggal.replaceAll("-", "");
  const urutan = (nomor.get(prefix) ?? 0) + 1;
  nomor.set(prefix, urutan);
  return prefix + "-" + String(urutan).padStart(3, "0");
}
export function desimal(teks: string) {
  try { return parseNonNegativeNumber(teks); } catch { return undefined; }
}
export function ukuranPacking(produk: string, packing: Packing) {
  return hitungPacking(packingLog(produk, packing, "").baris, packing.dibuang);
}
export function statusLog(log?: Log) {
  return log?.tahap ?? (log ? statusTahapLog(log.packing.length, log.selesai, !!log.alasanVoid) : "Belum dicatat");
}
export function statusQC(log?: Log) {
  return statusQCLog(log?.packing.map((p) => ukuranPacking(log.produk, p)) ?? []);
}
function dataAwal(): Sesi {
  const hari = hariIni();
  const rencana = [
    { produk: "minyak", batch: 2, pic: "Tim masak pagi", prioritas: "Tinggi" },
    { produk: "bumbu", batch: 1, pic: "Tim masak pagi", prioritas: "Sedang" },
    { produk: "adonan", batch: 1, pic: "Tim siang", prioritas: "Tinggi" },
  ].map((r) => ({ ...r, id: idBaru("RP", hari), nomorLog: idBaru("LP", hari), tanggal: hari }));
  const log = (produk: string, tgl: string, batch: number, hasil: number, info: Partial<Log> = {}): Log => {
    const masak = { tanggal: tgl, batch, hasil, pic: "Tim masak pagi", catatan: "", timbang: {} };
    return {
      id: idBaru("LP", tgl), produk, pencatat: "Inventory", masak, packing: [],
      masakAwal: info.alasanVoid ? undefined : masak, ...info,
    };
  };
  const tgl = setelah(hari, -2);
  return { rencana, logs: [
    log("adonan", hari, 1, 24300, { rencanaId: rencana[2].id, id: rencana[2].nomorLog }),
    log("minyak", tgl, 2, 8700, { packing: [{
      tanggal: tgl, pic: "Tim packing", baris: [
        { id: "botol150", jumlah: 20, gagal: 2 }, { id: "botol250", jumlah: 10, gagal: 0 }, { id: "refill", jumlah: 8, gagal: 0 },
      ], dibuang: 0, catatan: "Segel bocor",
    }] }),
    log("bumbu", setelah(hari, -3), 1, 25875, { selesai: true }),
    log("wonton", setelah(hari, -3), 1, 380, { alasanVoid: "Contoh dibatalkan" }),
  ] };
}
function baca() { return sesi ??= dataAwal(); }
function langganan(fn: () => void) {
  pendengar.add(fn);
  return () => { pendengar.delete(fn); };
}
export function useSesiProduksi() { return useSyncExternalStore(langganan, baca, () => kosong); }
export function simpanSesi(ubah: (awal: Sesi) => Sesi) {
  sesi = ubah(baca());
  for (const kabari of pendengar) kabari();
}
export function logRencana(s: Sesi, id: string) {
  return s.logs.find((l) => l.rencanaId === id && !l.alasanVoid);
}

export function proyeksiLog(log: Log, masak = log.masak, packing = log.packing) {
  return hitungMutasiLog({
    id: log.id, resep: resepLog(cariProduk(log.produk), masak), masak, stok: {},
    packing: packing.map((pack, i) => packingLog(log.produk, pack, String(i))),
  });
}

// Saldo contoh sudah memuat hasil masak Log bawaan, tetapi belum memuat packing.
export function stokKini(s: Sesi, abaikanMasak?: string, abaikanPacking?: { log: string; indeks: number }) {
  const awal = Object.fromEntries(Object.entries(bahan).map(([id, item]) => [id, { saldo: item.saldo, modal: item.harga }]));
  const mutasi: MutasiLog[] = [];
  for (const l of s.logs) {
    const kosong = { mutasi: [], terbuang: [] };
    const sebelum = l.masakAwal ? proyeksiLog(l, l.masakAwal, []) : kosong;
    if (l.alasanVoid) {
      mutasi.push(...voidMutasiLog(sebelum).mutasi);
      continue;
    }
    const aktif = proyeksiLog(l);
    const tahapPacking = abaikanPacking?.log === l.id ? "packing:" + abaikanPacking.indeks : undefined;
    const sesudah = { ...aktif, mutasi: aktif.mutasi.filter((r) =>
      (l.id !== abaikanMasak || r.tahap !== "masak") && r.tahap !== tahapPacking) };
    mutasi.push(...koreksiMutasiLog(sebelum, sesudah).mutasi);
  }
  const { saldo } = saldoMutasiLog(mutasi, awal);
  return Object.fromEntries(Object.entries(bahan).map(([id, item]) => [
    id, saldo[id] ? Number(saldo[id].saldo.decimal(3)) : item.saldo,
  ])) as Record<Bahan, number>;
}

export function minusPacking(sesi: Sesi, log: Log, packing: Packing, indeks: number) {
  const saldo = stokKini(sesi, undefined, { log: log.id, indeks });
  const { mutasi } = proyeksiLog(log, log.masak, [packing]);
  const stok = Object.fromEntries(Object.entries(bahan).map(([id, b]) => [id, { saldo: saldo[id as Bahan], modal: b.harga }]));
  const keluar = mutasi.filter((m) => m.tahap === "packing:0" && m.kolom === "Pakai Produksi" && Object.hasOwn(bahan, m.barang));
  const { peringatan } = saldoMutasiLog(keluar, stok);
  return [...new Map(peringatan.map((p) => [p.barang, p])).values()].map((p) => {
    const b = bahan[p.barang as Bahan];
    return { nama: b.nama, satuan: b.satuan, saldo: Number(p.sesudah.decimal(3)) };
  });
}
