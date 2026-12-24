import type { Akses } from "../masuk/sesi";
import { centralKitchen, outlet } from "../gaya/workspaces";

export function merekRuang(slug: string, akses: Akses) {
  if (slug === centralKitchen.slug) return "snara";
  if (slug !== outlet.slug || akses.status !== "aktif") return undefined;
  if (akses.lokasiKaryawan === undefined) return "menunggu";
  return akses.lokasiKaryawan === "00" ? "snara" : undefined;
}
