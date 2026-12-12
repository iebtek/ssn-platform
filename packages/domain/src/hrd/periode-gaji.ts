import { pratinjauResign } from "#domain/karyawan-resign";
import type { SkemaGaji } from "#domain/hrd/kontrak-gaji";

export function periodeGaji(bulan: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(bulan) || bulan.startsWith("0000") || bulan === "9999-12-01") {
    throw new Error("Pilih bulan kalender yang valid.");
  }
  const awal = new Date(bulan + "T00:00:00Z");
  const depan = new Date(awal);
  depan.setUTCMonth(awal.getUTCMonth() + 1);
  const berikutnya = depan.toISOString().slice(0, 10);
  const bulanBayar = berikutnya.slice(0, 7);
  return {
    bulan, berikutnya,
    akhir: new Date(depan.getTime() - 86_400_000).toISOString().slice(0, 10),
    batasBanding: bulanBayar + "-02T23:59:00+07:00",
    bandingDitutup: bulanBayar + "-03T00:00:00+07:00",
    tf1: bulanBayar + "-05", tf2: bulanBayar + "-15", anjuranTutup: bulanBayar + "-16",
  };
}

export type TahapBayarGaji = { status: "belum_dibayar" | "dibayar" | "menunggu"; sebab?: string; pada?: string; nominal?: number | null };
export const statusRekapGaji = {
  belum_tersedia: "Belum tersedia", belum_dibayar: "Belum dibayar", tf1: "Sudah TF 1",
  tf2: "Sudah TF 2", lengkap: "Sudah TF 1 & TF 2", menunggu: "Menunggu",
} as const;

export function statusGaji(tf1: TahapBayarGaji | null, tf2: TahapBayarGaji | null): keyof typeof statusRekapGaji {
  if (tf1?.status === "dibayar" && tf2?.status === "dibayar") return "lengkap";
  if (tf1?.status === "menunggu" || tf2?.status === "menunggu") return "menunggu";
  if (tf1?.status === "dibayar") return "tf1";
  if (tf2?.status === "dibayar") return "tf2";
  return tf1 || tf2 ? "belum_dibayar" : "belum_tersedia";
}

export function langkahGaji(periode: ReturnType<typeof periodeGaji>, sekarang: Date, tertutup: boolean,
  tf1Selesai: boolean, tf2Selesai: boolean) {
  if (tertutup) return 4;
  if (sekarang < new Date(periode.bandingDitutup)) return 0;
  if (!tf1Selesai) return 1;
  return tf2Selesai ? 3 : 2;
}

export function bolehTutupGaji(peran: string, periode: ReturnType<typeof periodeGaji>, sekarang: Date, tertutup: boolean) {
  return ["owner", "manager", "hrd"].includes(peran) && sekarang >= new Date(periode.bandingDitutup) && !tertutup;
}

type KaryawanPeriode = {
  outlet_id: string;
  tampil_di_web: boolean;
  wajib_absen: boolean;
  tanggal_tercatat: string | null;
  tanggal_keluar: string | null;
  absenSahTerakhir: string | null;
};

export function kelayakanGaji(karyawan: KaryawanPeriode, periode: ReturnType<typeof periodeGaji>, absenSahTerakhir: string | null) {
  if (karyawan.outlet_id === "HO") return { masukRekap: false, tidakTampil: false };
  if (karyawan.absenSahTerakhir) return { masukRekap: true, tidakTampil: false };
  const mulai = karyawan.tanggal_tercatat;
  const keluar = karyawan.tanggal_keluar;
  const calon = karyawan.tampil_di_web && (!mulai || mulai <= periode.akhir) && (!keluar || keluar >= periode.bulan);
  return {
    masukRekap: calon && (!absenSahTerakhir || !karyawan.wajib_absen),
    tidakTampil: !!(calon && karyawan.wajib_absen && absenSahTerakhir && (!mulai || mulai <= absenSahTerakhir)),
  };
}

function tambahBulan(tanggal: string, bulan: number) {
  const hasil = new Date(tanggal);
  const hari = hasil.getUTCDate();
  hasil.setUTCMonth(hasil.getUTCMonth() + bulan + 1, 0);
  hasil.setUTCDate(Math.min(hari, hasil.getUTCDate()));
  return hasil.toISOString().slice(0, 10);
}

export function skemaGajiPeriode(karyawan: { tanggal_tercatat: string | null; tanggal_keluar: string | null;
  jenis_resign: string | null; skema_manual: string | null }, akhir: string): SkemaGaji | null {
  const manual = karyawan.skema_manual?.trim().toLowerCase();
  if (manual) {
    if (manual === "normal" || manual === "probation") return manual;
    if (manual.startsWith("resign baik-baik")) return "resign_baik_baik";
    if (manual.startsWith("dikeluarkan")) return "dikeluarkan";
    if (manual.startsWith("resign mendadak")) {
      if (/\b0%|tanpa hak/.test(manual)) return "resign_mendadak_tanpa_hak";
      if (/50%/.test(manual)) return "resign_mendadak_sampai_sebulan";
      if (/75%/.test(manual)) return "resign_mendadak_lebih_sebulan";
    }
    return null;
  }
  const { tanggal_tercatat: mulai, tanggal_keluar: keluar, jenis_resign: jenis } = karyawan;
  if (!keluar || keluar <= akhir) {
    if (jenis === "baik-baik") return "resign_baik_baik";
    if (jenis === "dikeluarkan") return "dikeluarkan";
    if (!keluar && jenis === "mendadak") return null;
  }
  if (keluar && keluar <= akhir) {
    if (jenis !== "mendadak" || !mulai) return null;
    const { persen } = pratinjauResign("mendadak", mulai, keluar);
    if (persen === null) return null;
    if (persen === 0) return "resign_mendadak_tanpa_hak";
    return persen === 50 ? "resign_mendadak_sampai_sebulan" : "resign_mendadak_lebih_sebulan";
  }
  return mulai && tambahBulan(mulai, 3) > akhir ? "probation" : "normal";
}
