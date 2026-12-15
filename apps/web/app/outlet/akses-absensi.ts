import { komunikasi } from "../_hrd/komunikasi-data";
import type { Akses } from "../masuk/sesi";

export const pesanAbsensiKantorPusat = "Absensi hanya tersedia untuk karyawan Outlet dan Central Kitchen.";

export function periksaKantorPusat(akses: Akses) {
  return akses.status === "aktif" && akses.teamOutlet && ["owner", "manager", "hrd"].includes(akses.peran);
}

export async function cekGalatKantorPusat(error: { code: string; message: string } | null, periksa: boolean) {
  if (!periksa || error?.code !== "42501" || error.message !== "AKSES_DITOLAK") return;
  const data = await komunikasi<{ outlet_id: string } | null>("hrd_data_diri").catch(() => null);
  if (data?.outlet_id === "HO") {
    throw new Error(pesanAbsensiKantorPusat);
  }
}
