import { Status } from "../../central-kitchen/_bersama/tabel";
import type { StatusFreelance } from "../../../../../packages/domain/src/hrd/freelance";

export const statusFreelance = {
  berjalan: ["Berjalan", "Berjalan"],
  menunggu_hrd: ["Menunggu HRD", "Perlu dicek"],
  menunggu_pembayaran: ["Menunggu pembayaran", "Menunggu"],
  sudah_dibayar: ["Sudah dibayar", "Selesai"],
  ditolak_hrd: ["Ditolak HRD", "Gagal"],
} as const satisfies Record<StatusFreelance, readonly [string, string]>;

export function LabelShiftFreelance({ status }: { status: StatusFreelance | null }) {
  const [nilai, varian] = status ? statusFreelance[status] : ["Belum dicatat", "Belum dicatat"] as const;
  return <Status nilai={nilai} varian={varian} />;
}
