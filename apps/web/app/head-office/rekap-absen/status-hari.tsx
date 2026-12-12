import { formatNumber } from "@ssn/domain";
import { nilaiHariAbsen } from "../../../../../packages/domain/src/hrd/rekap-absen";
import { Status } from "../../central-kitchen/_bersama/status";
import type { HariAbsen } from "./data";

export function StatusHariAbsen({ hari, tampilTemuan }: { hari: HariAbsen; tampilTemuan?: boolean }) {
  const nilai = nilaiHariAbsen(hari);
  if (tampilTemuan && hari.perlu_dicek) return <Status nilai="Perlu dicek" />;
  if (hari.banding.some((b) => b.status === "Menunggu HRD")) return <Status nilai="Menunggu banding" varian="Menunggu" />;
  if (hari.penolakan) return <Status nilai={hari.penolakan === "foto_ditolak" ? "Foto ditolak" : "Ditolak HRD"} varian="Void" />;
  if (hari.perlu_dicek) return <Status nilai="Perlu dicek" />;
  if (nilai.alpa) return <Status nilai="Alpa" varian="Void" />;
  if (!nilai.hadir && hari.bagian_kosong) return <Status nilai={hari.bagian_kosong === "masuk" ? "Masuk kosong" : "Pulang kosong"} varian="Minus" />;
  if (nilai.sakit) return <Status nilai="Sakit" varian="Direncanakan" />;
  if (nilai.izin) return <Status nilai="Izin" varian="Direncanakan" />;
  if (nilai.libur) return <Status nilai="Libur" varian="Nonaktif" />;
  if (nilai.hadir && hari.izin_sebagian) return <Status nilai="Masuk sebagian" varian="Direncanakan" />;
  if (nilai.hadir && hari.lembur) return <Status nilai="Lembur" varian="Direncanakan" />;
  if (nilai.hadir && hari.jadwal === "libur") return <Status nilai="Di luar jadwal" varian="Menunggu" />;
  if (nilai.telat) return <Status nilai={"Telat " + formatNumber(nilai.telat) + " mnt"} varian="Menunggu" />;
  if (nilai.hadir) return <Status nilai="Hadir" varian="Selesai" />;
  return <Status nilai="Belum dicatat" />;
}
