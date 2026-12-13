import { db } from "@ssn/db";
import { labelTemuanAbsen, type HariRekapAbsen, type TemuanAbsen } from "../../../../../packages/domain/src/hrd/rekap-absen";
import { bulan as geserBulan, tanggal } from "../../central-kitchen/_bersama/tanggal-ck";

export type JejakPutusan = {
  jenis: "hari" | "foto"; putusan: "ok" | "sah" | "tolak"; alasan: string | null;
  dibuat: string; atribut: string[]; sebab: TemuanAbsen[]; peran_pelaku?: "owner" | "hrd";
};
export type HariAbsen = HariRekapAbsen & {
  outlet_id: string; outlet: string; revisi: string | null; sebab: TemuanAbsen[]; jejak: JejakPutusan[];
  sebab_cepat?: "Sakit" | "Izin" | null;
  belum_absen: boolean;
};
export type OrangAbsen = { id: string; nama: string; outlet_id: string; outlet: string; hari: HariAbsen[] };
export type RekapAbsen = { sampai: string; tertutup: boolean; outlet: { id: string; nama: string }[]; orang: OrangAbsen[] };
export type BarisTemuan = HariAbsen & { subjek: string; nama: string; id: string };

export const rekapPath = "/head-office/rekap-absen/";
const bulanID = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
export const labelBulan = (b: string) => bulanID.format(tanggal(b + "-01"));
export const bulanValid = (b: string | null): b is string => !!b && /^\d{4}-(0[1-9]|1[0-2])$/.test(b);
const awalRekap = "2024-01";
export function bulanRekap(tautan: string | null, sekarang: string) {
  const nilai = tautan?.length === 10 && tautan.endsWith("-01") ? tautan.slice(0, 7) : tautan;
  return bulanValid(nilai) && nilai >= awalRekap && nilai <= sekarang
    ? nilai : sekarang;
}

export function opsiBulanRekap(sekarang: string) {
  const opsi: string[] = [];
  for (let bulan = awalRekap + "-01"; bulan.slice(0, 7) <= sekarang; bulan = geserBulan(bulan, 1)) opsi.push(bulan);
  return opsi;
}
export const labelSebab = (sebab: readonly TemuanAbsen[]) => sebab.map((s) => labelTemuanAbsen[s]).join(" · ");
export const jamAbsen = (waktu: string | null) => waktu?.slice(0, 5).replace(":", ".") || "—";
export const menjadiTemuan = (o: OrangAbsen, b: HariAbsen): BarisTemuan =>
  ({ ...b, id: o.id + ":" + b.tanggal, subjek: o.id, nama: o.nama });

export async function bacaRekapAbsen(bulan: string, outlet?: string, karyawan?: string) {
  const { data, error } = await db().rpc("hrd_p48_rekap", {
    p_bulan: bulan + "-01", p_outlet: outlet || undefined, p_karyawan: karyawan || undefined,
  });
  if (error) throw new Error(error.code === "P0001" ? error.message : "Rekap absen belum bisa dimuat.");
  return data as unknown as RekapAbsen;
}

export async function putusHari(rows: readonly BarisTemuan[], putusan: "sah" | "tolak", alasan?: string) {
  const { data, error } = await db().rpc("hrd_p48_putus_hari", {
    p_items: rows.map(({ subjek,tanggal,revisi,sebab }) => ({ subjek,tanggal,revisi,sebab })),
    p_putusan: putusan, p_alasan: alasan,
  });
  if (error) throw new Error(error.code === "P0001" ? error.message : "Putusan absen belum bisa disimpan.");
  return data ?? 0;
}
