export const hariTahanLogistik = 3 * 24 * 60 * 60 * 1_000;

export type RuteLogistik = {
  outlet: readonly string[];
  berangkat: string | null;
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

export function galatTujuanRute(tujuan: readonly TujuanRute[], reguler: readonly TujuanRute[] = [], berangkat = "") {
  const outletTerpakai = new Set(reguler.map((baris) => baris.outlet));
  const jamReguler = new Set(reguler.map((baris) => baris.tiba));
  return tujuan.map(({ outlet, tiba }, i) => {
    const ganda = outletTerpakai.has(outlet);
    outletTerpakai.add(outlet);
    if (!outlet) return "Pilih outlet tujuan.";
    if (ganda) return "Outlet ini sudah dipilih.";
    if (!tiba) return "Isi jam tiba.";
    if (jamKeMenit(tiba) === null) return "Isi jam dalam format HH:MM.";
    if (berangkat && tiba < berangkat) return "Jam tiba tidak boleh sebelum batas berangkat.";
    if (jamReguler.has(tiba)) return "Jam sudah dipakai oleh jadwal reguler.";
    const sebelumnya = tujuan[i - 1]?.tiba;
    return sebelumnya && jamKeMenit(sebelumnya) !== null && tiba <= sebelumnya
      ? "Jam tiba harus setelah " + sebelumnya.replace(":", ".") + "." : "";
  });
}

export function ruteUntukHari(rutin: RuteLogistik | null, pengecualian?: PengecualianRute): RuteLogistik | null {
  if (!pengecualian) return rutin;
  if (pengecualian.jenis !== "Tambah rute") return null;
  if (!rutin) return pengecualian.rute ?? null;
  return { ...rutin, outlet: [...new Set([...rutin.outlet, ...pengecualian.outlet])] };
}

export function batasCheckPoint(rute: RuteLogistik | null, jenis: "Berangkat" | "Tiba", outlet: string, urutan: number) {
  if (!rute) return null;
  if (jenis === "Berangkat") return rute.berangkat;
  if (!rute.outlet.includes(outlet) || !Number.isInteger(urutan) || urutan < 1) return null;
  return rute.tiba[Math.min(urutan, rute.tiba.length) - 1] ?? null;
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

export type StatusAkhirAmbil = "Terambil" | "Tidak terambil" | "Dikecualikan" | "Dibatalkan";
export type StatusAmbil = "Menunggu" | "Menunggu konfirmasi" | StatusAkhirAmbil;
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
