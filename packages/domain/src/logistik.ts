export const hariTahanLogistik = 3 * 24 * 60 * 60 * 1_000;

export type RuteLogistik = {
  outlet: readonly string[];
  tiba: readonly string[];
};
export type JenisPengecualianRute = "Tidak jalan" | "Diganti" | "Tambah rute";
export type PengecualianRute = {
  jenis: JenisPengecualianRute;
  outlet: readonly string[];
  rute?: RuteLogistik;
};

export function jamKeMenit(jam: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) return null;
  const [pukul, menit] = jam.split(":").map(Number);
  return pukul * 60 + menit;
}

export type TujuanRute = { outlet: string; tiba: string };

export function galatTujuanRute(
  tujuan: readonly TujuanRute[],
  jadwalLain: readonly (TujuanRute & { tanggal?: string })[] = [],
  jenisLain: "reguler" | "khusus" = "reguler",
) {
  const jadwal = (tanggal?: string) => jenisLain + (tanggal ? " tanggal " + tanggal : "") + ".";
  const outletTerpakai = new Set<string>();
  return tujuan.map(({ outlet, tiba }, i) => {
    const ganda = outletTerpakai.has(outlet);
    outletTerpakai.add(outlet);
    if (!outlet) return "Pilih outlet tujuan.";
    if (ganda) return "Outlet ini sudah dipilih.";
    const outletBentrok = jadwalLain.find((baris) => baris.outlet === outlet);
    if (outletBentrok) return "Outlet sudah ada dalam jadwal " + jadwal(outletBentrok.tanggal);
    if (!tiba) return "Isi jam tiba.";
    if (jamKeMenit(tiba) === null) return "Isi jam dalam format HH:MM.";
    const jamBentrok = jadwalLain.find((baris) => baris.tiba === tiba);
    if (jamBentrok) return "Jam sudah dipakai oleh jadwal " + jadwal(jamBentrok.tanggal);
    const sebelumnya = tujuan[i - 1]?.tiba;
    return sebelumnya && jamKeMenit(sebelumnya) !== null && tiba <= sebelumnya
      ? "Jam tiba harus setelah " + sebelumnya.replace(":", ".") + "." : "";
  });
}

export function ruteUntukHari(rutin: RuteLogistik | null, pengecualian?: PengecualianRute): RuteLogistik | null {
  if (!pengecualian) return rutin;
  if (pengecualian.jenis !== "Tambah rute") return null;
  if (!rutin) return pengecualian.rute ?? null;
  const jamPerOutlet = new Map(rutin.outlet.map((outlet, i) => [outlet, rutin.tiba[i] ?? rutin.tiba.at(-1) ?? ""]));
  const jamKhusus = pengecualian.rute?.tiba;
  pengecualian.outlet.forEach((outlet, i) => {
    const eksplisit = jamKhusus?.[i];
    if (eksplisit != null || !jamPerOutlet.has(outlet)) {
      jamPerOutlet.set(outlet, eksplisit ?? jamKhusus?.at(-1) ?? rutin.tiba.at(-1) ?? "");
    }
  });
  return { outlet: [...jamPerOutlet.keys()], tiba: [...jamPerOutlet.values()] };
}

export function batasCheckPoint(rute: RuteLogistik | null, outlet: string) {
  if (!rute) return null;
  const indeks = rute.outlet.indexOf(outlet);
  return indeks < 0 ? null : rute.tiba[indeks] ?? rute.tiba.at(-1) ?? null;
}

export function statusWaktuLogistik(jam: string, batas: string | null) {
  const kejadian = jamKeMenit(jam);
  const akhir = batas === null ? null : jamKeMenit(batas);
  if (kejadian === null || akhir === null) return "Di luar jadwal";
  return kejadian <= akhir ? "Tepat" : "Telat";
}

export type TitikLogistik = { lintang: number; bujur: number };
export function jarakMeterLogistik(a: TitikLogistik, b: TitikLogistik) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lintang - a.lintang) * rad / 2) ** 2 +
    Math.cos(a.lintang * rad) * Math.cos(b.lintang * rad) * Math.sin((b.bujur - a.bujur) * rad / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function statusCheckPoint({
  waktu, jarak, radius, keputusan, dikecualikan = false, offline = false, selisihJamDetik = 0,
}: {
  waktu: "Tepat" | "Telat" | "Di luar jadwal";
  jarak: number | null; radius: number; keputusan?: "Setujui" | "Tolak";
  dikecualikan?: boolean;
  offline?: boolean;
  selisihJamDetik?: number;
}) {
  if (dikecualikan || keputusan === "Tolak") return "Tidak dihitung";
  if (keputusan === "Setujui") return waktu === "Di luar jadwal" ? "Tepat" : waktu;
  if (offline || selisihJamDetik > 300 || waktu === "Di luar jadwal" || jarak === null || jarak > radius) return "Perlu dicek";
  return waktu;
}

export type StatusAkhirAmbil = "Diserahkan" | "Terambil" | "Tidak terambil" | "Dikecualikan" | "Dibatalkan";
export type StatusAmbil = "Menunggu" | "Menunggu konfirmasi" | "Dalam perjalanan" | StatusAkhirAmbil;
export function statusAkhirAmbil({
  status, tanggal, hariIni, sekarang, jamLapor, ruteDikecualikan = false, koreksi,
}: {
  status: StatusAmbil; tanggal: string; hariIni: string; sekarang: number;
  jamLapor?: number; ruteDikecualikan?: boolean; koreksi?: StatusAkhirAmbil;
}): StatusAmbil {
  if (koreksi) return koreksi;
  if (status === "Dibatalkan") return status;
  if (ruteDikecualikan) return "Dikecualikan";
  if (status === "Menunggu" && tanggal < hariIni) return "Tidak terambil";
  if (status === "Menunggu konfirmasi" && jamLapor !== undefined && sekarang - jamLapor >= hariTahanLogistik) {
    return "Dikecualikan";
  }
  return status;
}

export function masihBisaKirimOffline(waktuHP: number, waktuServer: number) {
  return Number.isFinite(waktuHP) && Number.isFinite(waktuServer) &&
    waktuHP <= waktuServer && waktuServer - waktuHP <= hariTahanLogistik;
}
