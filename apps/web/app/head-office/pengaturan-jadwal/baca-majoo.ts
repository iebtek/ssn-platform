import { read, utils } from "xlsx";
import { bacaMajooOmzet } from "../../../../../packages/domain/src/hrd/impor-omzet-jadwal";
import type { Outlet } from "./data";

export async function bacaBerkasMajoo(file: File, outlet: Outlet[], hariIni: string) {
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Pilih berkas Detail Penjualan Majoo (.xlsx).");
  const isi = await file.arrayBuffer();
  const awal = new Uint8Array(isi, 0, Math.min(4, isi.byteLength));
  if (awal[0] !== 0x50 || awal[1] !== 0x4b) throw new Error("Berkas ini bukan Excel .xlsx.");
  const buku = read(isi, { sheets: 0 });
  const lembar = buku.Sheets[buku.SheetNames[0]];
  if (!lembar) throw new Error("Lembar Detail Penjualan kosong.");
  const rows = utils.sheet_to_json<(string | number | boolean | null)[]>(lembar, { header: 1, raw: true, defval: null });
  return bacaMajooOmzet(rows, outlet, hariIni, Boolean(buku.Workbook?.WBProps?.date1904));
}
