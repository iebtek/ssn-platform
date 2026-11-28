"use client";

import { useSyncExternalStore } from "react";
import { formatNumber, parseNonNegativeNumber } from "@ssn/domain";
import { setelah } from "../_bersama/tanggal-ck";
import { bahan, kebutuhan, type Bahan } from "./contoh";

export type Rencana = {
  id: string; tanggal: string; produk: string; batch: number; pic: string; prioritas: string;
  status: "Draf" | "Aktif" | "Void"; alasan?: string;
};
export type IsianLog = {
  tanggal: string; produk: string; batch: string; pic: string; prioritas: string;
  hasil: string; tahap: string; sesuai: string; qcOlah: string; packing: string; qcPacking: string;
  gagal: string; catatan: string; timbang: Partial<Record<Bahan, { sebelum: string; sesudah: string }>>;
};
export type Log = {
  id: string;
  rencanaId: string;
  asal?: string;
  status: "Draf" | "Tersimpan";
  isian: IsianLog;
  pembuat: string;
  pengubah?: string;
};

type Sesi = { rencana: Rencana[]; logs: Log[] };
const kosong: Sesi = { rencana: [], logs: [] };
let sesi: Sesi | undefined;
const pendengar = new Set<() => void>();
let nomor = 0;
export const hariIni = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
export const tanggalID = (iso: string) => new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date(iso + "T00:00:00Z"));
export function desimal(teks: string) {
  try { return parseNonNegativeNumber(teks); } catch { return undefined; }
}
export function ketikJumlah(teks: string) {
  const [bulat = "", ...pecahan] = teks.replace(/[^\d,]/g, "").split(",");
  return bulat.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (pecahan.length ? "," + pecahan.join("") : "");
}
export function isianBaru(r: Pick<Rencana, "tanggal" | "produk" | "batch" | "pic" | "prioritas">): IsianLog {
  return { tanggal: r.tanggal, produk: r.produk, batch: formatNumber(r.batch), pic: r.pic,
    prioritas: r.prioritas, hasil: "", tahap: "", sesuai: "Ya", qcOlah: "", packing: "", qcPacking: "",
    gagal: "", catatan: "", timbang: {} };
}
export const idBaru = (awalan: "RP" | "LP", tanggal: string) =>
  awalan + "-" + tanggal.replaceAll("-", "") + "-" + String(++nomor).padStart(3, "0");
function dataAwal(): Sesi {
  const hari = hariIni();
  const hariAngka = new Date(hari + "T00:00:00Z").getUTCDay();
  const jumat = setelah(hari, -((hariAngka + 2) % 7 || 7));
  const rencana = [
    { tanggal: hari, produk: "bumbu", batch: 1, pic: "Inventory", prioritas: "Normal" },
    { tanggal: hari, produk: "wonton", batch: 1, pic: "Manager", prioritas: "Normal" },
    { tanggal: jumat, produk: "adonan", batch: 1, pic: "Inventory", prioritas: "Normal" },
  ].map((r): Rencana => ({ ...r, id: idBaru("RP", r.tanggal), status: "Aktif" }));
  const [bumbu, , adonan] = rencana;
  return {
    rencana,
    logs: [
      { id: idBaru("LP", hari), rencanaId: bumbu.id, status: "Draf", pembuat: "Inventory", isian: isianBaru(bumbu) },
      { id: idBaru("LP", jumat), rencanaId: adonan.id, status: "Tersimpan", pembuat: "Inventory",
        isian: { ...isianBaru(adonan), hasil: "24.000", tahap: "Packing", qcOlah: "Lolos" } },
    ],
  };
}
function baca() { return sesi ??= dataAwal(); }
function langganan(fn: () => void) {
  pendengar.add(fn);
  return () => { pendengar.delete(fn); };
}
export function useSesiProduksi() {
  return useSyncExternalStore(langganan, baca, () => kosong);
}
export function simpanSesi(ubah: (awal: Sesi) => Sesi) {
  sesi = ubah(baca());
  for (const kabari of pendengar) kabari();
}
export const logOlah = (s: Sesi, id: string) => s.logs.find((l) => l.rencanaId === id && !l.asal);

export function riwayatPacking(logs: readonly Log[], asal: Log, selain?: string) {
  return logs.filter((l) => (l.id === asal.id || l.asal === asal.id) && l.id !== selain &&
    l.status === "Tersimpan" && (desimal(l.isian.packing) ?? 0) > 0)
    .sort((a, b) => a.isian.tanggal.localeCompare(b.isian.tanggal));
}

export function stokSebelum(logs: readonly Log[], id?: string) {
  const saldo = Object.fromEntries(Object.entries(bahan).map(([k, v]) => [k, v.saldo])) as Record<Bahan, number>;
  for (const l of logs) {
    if (l.asal || l.status !== "Tersimpan" || l.id === id) continue;
    const batch = desimal(l.isian.batch) ?? 0;
    for (const r of kebutuhan([{ produk: l.isian.produk, batch }])) saldo[r.id] -= r.mentah;
    if (l.isian.produk === "adonan") saldo.adonan += desimal(l.isian.hasil) ?? 0;
  }
  return saldo;
}
