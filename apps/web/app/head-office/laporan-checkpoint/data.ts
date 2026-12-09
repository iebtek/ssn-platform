import { rpcLogistik } from "../checkpoint/rpc";

export type CheckPointLaporan = {
  id: string; tanggal: string; jenis: "Berangkat" | "Tiba"; outlet_id: string; outlet: string;
  waktu: string; batas: string | null; jam_server: string; jam_hp: string | null;
  offline: boolean; selisih_jam_detik: number | null;
  foto: string | null; lintang: number | null; bujur: number | null; akurasi: number | null;
  jarak_meter: number | null; radius_meter: number; alasan_lokasi: string;
  penyebab_telat: string; keterangan: string; status: string; status_waktu: string;
  alasan_keputusan: string | null; koreksi: string | null; alasan_koreksi: string | null;
  barang_lengkap: boolean | null;
};
export type Laporan = {
  bulan: string; bulan_ini: string; bulan_tersedia: string[]; boleh_sampling: boolean; baris: CheckPointLaporan[];
};

export const keputusan = ["Tepat", "Telat", "Tidak dihitung"] as const;
export type Putusan = "Setujui" | "Tolak";
export const muatLaporan = (bulan: string) => rpcLogistik<Laporan>("hrd_laporan_checkpoint", { bulan });
export const jam = new Intl.DateTimeFormat("id-ID", { timeZone:"Asia/Jakarta", hour:"2-digit", minute:"2-digit", hourCycle:"h23" });
const namaBulan = new Intl.DateTimeFormat("id-ID", { timeZone:"UTC", month:"long", year:"numeric" });
export const bulanLabel = (tanggal: string) => namaBulan.format(new Date(tanggal+"T00:00:00Z"));
export const jamBatas = (c: CheckPointLaporan) => c.batas?.slice(0,5).replace(":",".") ?? "—";
export const lokasi = (c: CheckPointLaporan) => c.outlet_id === "00" ? c.outlet : c.outlet_id + "-" + c.outlet;
export const jarak = (c: CheckPointLaporan) => c.jarak_meter === null ? "GPS bermasalah" : Math.round(c.jarak_meter) + " m";
export function catatanWaktu(c: CheckPointLaporan) {
  const detik = c.selisih_jam_detik ?? 0;
  if (!c.offline && detik <= 300) return "";
  const selisih = detik < 60 ? detik + " dtk" : Math.round(detik / 60) + " mnt";
  return (c.offline ? "Offline · " : "") + "selisih jam " + selisih;
}
