import { PilihBulan } from "../../central-kitchen/_bersama/pilih-bulan";
import { Status } from "../../central-kitchen/_bersama/status";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import type { DataBerkah, Hasil, OutletBerkah } from "./data";

const formatBulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

export function namaBulan(bulan: string) {
  return formatBulan.format(new Date(bulan + "T00:00:00Z"));
}

export function geserBulan(bulan: string, selisih: number) {
  const tanggal = new Date(bulan + "T00:00:00Z");
  tanggal.setUTCMonth(tanggal.getUTCMonth() + selisih);
  return tanggal.toISOString().slice(0, 10);
}

export function PilihanBulan({ data, bulan, pilih, disabled }: {
  data: DataBerkah; bulan: string; pilih: (bulan: string) => void; disabled?: boolean;
}) {
  const opsi = [...new Set([geserBulan(data.aktif, 1), data.aktif, geserBulan(data.aktif, -1), ...data.bulan_tersedia, bulan])]
    .sort();
  return <PilihBulan label="Bulan Seblak Berkah" nilai={bulan} opsi={opsi} ubah={pilih} disabled={disabled} />;
}

const sebab = {
  outlet: "Outlet tidak dapat",
  keluar: "sudah keluar",
  tidak_tampil: "Tidak tampil",
  masa_kerja: "masa kerja kurang dari 14 hari",
  review: "belum kirim review voucher lalu",
} as const;

export function labelKelayakan(hasil: Hasil) {
  if (hasil.status === "layak") return "Layak";
  if (hasil.status === "alpa") return "Hangus";
  if (hasil.status === "perlu_dicek") return "Perlu dicek";
  return "Tidak layak";
}

export const varianStatusBerkah = {
  Layak: "Selesai",
  "Sudah dibayar": "Selesai",
  "Belum dibayar": "Menunggu",
  "Perlu dicek": "Perlu dicek",
  Hangus: "Gagal",
  "Tidak layak": "Nonaktif",
} as const;

export function LabelBerkah({ hasil, riwayat }: { hasil: Hasil; riwayat?: boolean }) {
  const { status } = hasil;
  if (status === "layak") {
    const nilai = hasil.dibayar_pada ? "Sudah dibayar" : riwayat ? "Belum dibayar" : "Layak";
    return <Status nilai={nilai} varian={varianStatusBerkah[nilai]} />;
  }
  if (status === "perlu_dicek") return <Status nilai="Perlu dicek" />;
  const kejadian = hasil.kejadian.filter((a) => a.status === "alpa").at(-1);
  const rincian = status === "alpa" ? "alpa" + (kejadian ? " " + formatTanggal(kejadian.tanggal) : "") : sebab[status];
  const nilai = labelKelayakan(hasil);
  return <Status nilai={nilai} rincian={rincian} varian={varianStatusBerkah[nilai]} />;
}

export function namaOutlet(outlet: OutletBerkah) {
  return outlet.id + "-" + outlet.nama;
}
