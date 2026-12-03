import { db, pesanGalatCK } from "@ssn/db";
import { susunOpnameHariIni, type DataOpnameHariIni } from "@ssn/domain";
import { semua } from "../inventori-stok/data";
import type { RingkasanJadwal } from "./kartu-opname-hari-ini";

export async function bacaJadwalHariIni(): Promise<RingkasanJadwal> {
  const klien = db();
  const { data: hasil, error } = await klien.rpc("ck_opname_hari_ini");
  if (error) throw new Error(pesanGalatCK(error));
  if (!hasil || typeof hasil !== "object" || Array.isArray(hasil) ||
    typeof hasil.tanggal !== "string" || !Array.isArray(hasil.baris)) {
    throw new Error("Jadwal opname belum bisa dibaca.");
  }
  const data = hasil as unknown as DataOpnameHariIni;
  const { tanggal } = data;
  const { baris, hitung } = susunOpnameHariIni(data, tanggal);
  const denganNomor: RingkasanJadwal["baris"] = baris;
  const tanpaNomor = denganNomor.filter((b) => b.status === "sudah" && !b.sudah_nomor);
  if (tanpaNomor.length) {
    const dokumen = await semua((a, b) => klien.from("ck_stok_opname").select("id,nomor")
      .eq("tanggal", tanggal).eq("status", "Tersimpan").order("dibuat_pada", { ascending: false }).order("id").range(a, b));
    if (dokumen.length) {
      const idKeNomor = new Map(dokumen.map((d) => [d.id, d.nomor]));
      const cocok = await semua((a, b) => klien.from("ck_stok_opname_baris").select("item_id,opname_id")
        .in("opname_id", dokumen.map((d) => d.id)).not("stok_fisik", "is", null).order("id").range(a, b));
      const rank = new Map(dokumen.map((d, i) => [d.id, i]));
      const nomor = new Map(cocok.sort((a, b) => rank.get(b.opname_id)! - rank.get(a.opname_id)!)
        .map((b) => [b.item_id, idKeNomor.get(b.opname_id)]));
      for (const b of tanpaNomor) b.sudah_nomor = nomor.get(b.item_id);
    }
  }
  return { tanggal, draf: data.draf, hitung, baris: denganNomor };
}
