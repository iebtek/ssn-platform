import type { BerkasDrive, sumberGoogle } from "./google.ts";

export type Kategori = {
  id: string; nama: string; nama_lama: string | null; aktif: boolean;
  drive_id: string | null; template_spk: boolean;
};

export async function periksaTumpangTindih(
  api: Pick<ReturnType<typeof sumberGoogle>, "sumber" | "induk">,
  kategori: readonly Kategori[], file: BerkasDrive, template: boolean, idLama?: string,
) {
  const peringatan: string[] = [];
  const atas = template ? new Set<string>() : await api.induk(file);
  for (const lain of kategori) {
    if (lain.id === idLama || !lain.aktif || !lain.drive_id) continue;
    const galat = "Link sama atau folder bertumpuk dengan kategori " + lain.nama + ".";
    if (lain.drive_id === file.id || atas.has(lain.drive_id)) throw new Error(galat);
    if (template || lain.template_spk) continue;
    let indukLain: Set<string>;
    try {
      indukLain = await api.induk(await api.sumber(lain.drive_id, false));
    } catch {
      peringatan.push("Sumber " + lain.nama + " belum bisa diperiksa untuk tumpang tindih.");
      continue;
    }
    if (indukLain.has(file.id)) throw new Error(galat);
  }
  return peringatan;
}
