"use client";

import { useSyncExternalStore } from "react";
import { parseNonNegativeNumber } from "@ssn/domain";
import { hariIni, setelah } from "../_bersama/tanggal-ck";
import { acuanPacking, bahan, cariProduk, totalBahan, type Bahan, type JenisKemasan } from "./contoh";
import { hitungPacking } from "./aturan";

export { hariIni };
export const tanggalID = (iso: string) => new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
}).format(new Date(iso + "T00:00:00Z"));

export type Rencana = { id: string; tanggal: string; produk: string; batch: number; pic: string; prioritas: string; nomorLog?: string; void?: boolean };
export type LogMasak = { tanggal: string; batch: number; hasil: number; pic: string; catatan: string; timbang: Partial<Record<Bahan, number>> };
export type KemasanDipacking = { id: JenisKemasan; jumlah: number; gagal: number };
export type Packing = { tanggal: string; pic: string; baris: KemasanDipacking[]; dibuang: number; catatan: string };
export type Log = {
  id: string; rencanaId?: string; produk: string; masak: LogMasak; packing: Packing[];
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
export function ketikJumlah(teks: string) {
  const [bulat = "", ...pecahan] = teks.replace(/[^\d,]/g, "").split(",");
  return bulat.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (pecahan.length ? "," + pecahan.join("") : "");
}
export function ukuranPacking(produk: string, packing: Packing) {
  const p = cariProduk(produk);
  return hitungPacking(packing.baris.map((r) => ({ ...r, isi: p.kemasan.find((k) => k.id === r.id)!.isi })), packing.dibuang);
}
export function statusLog(log?: Log) {
  if (!log) return "Belum dicatat";
  if (log.alasanVoid) return "Void";
  if (log.selesai) return "Selesai";
  return log.packing.length ? "Dipacking" : "Dimasak";
}
export function statusQC(log?: Log) {
  if (!log?.packing.length) return "—";
  const semua = log.packing.map((p) => ukuranPacking(log.produk, p));
  const gagal = semua.reduce((n, p) => n + p.gagal, 0);
  const terpakai = semua.reduce((n, p) => n + p.terpakai, 0);
  return gagal === 0 ? "Lolos" : gagal === terpakai ? "Tidak lolos" : "Lolos sebagian";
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
    log("bumbu", setelah(hari, -3), 1, 25600, { selesai: true }),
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

// Saldo awal sudah mencakup hasil masak dari log bawaan. Terapkan selisih setelah koreksi atau Void.
export function stokKini(s: Sesi, abaikanMasak?: string) {
  const stok = Object.fromEntries(Object.entries(bahan).map(([id, item]) => [id, item.saldo])) as Record<Bahan, number>;
  for (const l of s.logs) {
    const masak = l.alasanVoid || l.id === abaikanMasak ? undefined : l.masak;
    const selisihBatch = (masak?.batch ?? 0) - (l.masakAwal?.batch ?? 0);
    if (selisihBatch) {
      for (const r of totalBahan([{ produk: l.produk, batch: Math.abs(selisihBatch) }])) {
        stok[r.id] -= Math.sign(selisihBatch) * r.butuh;
      }
    }
    if (l.produk === "adonan") stok.adonan += (masak?.hasil ?? 0) - (l.masakAwal?.hasil ?? 0);
    if (l.alasanVoid) continue;
    for (const p of l.packing) {
      for (const r of p.baris) for (const b of acuanPacking[r.id].bahan) stok[b] -= r.jumlah;
    }
  }
  return stok;
}
