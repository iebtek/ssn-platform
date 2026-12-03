import { formatNumber } from "#domain/format";

export type JadwalOpname = {
  setiap: number;
  periode: string;
  hari: string[];
  urutan: string;
  tanggal: number;
  bulanan: string;
  mulai?: string;
};

const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const urutan = ["pertama", "kedua", "ketiga", "keempat", "kelima"];
const patokanLama = "2026-01-05";
const msHari = 86_400_000;
const waktu = (iso: string) => Date.parse(iso + "T00:00:00Z");
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const hariPekan = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7;
const nomorBulan = (ms: number) => {
  const d = new Date(ms);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};
const tanggalBulan = (bulan: number, tanggal: number) =>
  Date.UTC(Math.floor(bulan / 12), bulan % 12, tanggal);

function dalamBulan(j: JadwalOpname, bulan: number) {
  if (j.bulanan === "tanggal") {
    const t = tanggalBulan(bulan, j.tanggal);
    return nomorBulan(t) === bulan ? t : NaN;
  }
  const h = hari.indexOf(j.hari[0] ?? "");
  if (h < 0) return NaN;
  if (j.urutan === "terakhir") {
    const akhir = tanggalBulan(bulan + 1, 0);
    return akhir - ((hariPekan(akhir) - h + 7) % 7) * msHari;
  }
  const awal = tanggalBulan(bulan, 1);
  const n = urutan.indexOf(j.urutan);
  if (n < 0) return NaN;
  const t = awal + ((h - hariPekan(awal) + 7) % 7 + n * 7) * msHari;
  return nomorBulan(t) === bulan ? t : NaN;
}

export function jadwalOpnameSampai(j: JadwalOpname, tanggal: string): string | undefined {
  const akhir = waktu(tanggal);
  const mulai = j.mulai ? waktu(j.mulai) : -Infinity;
  const patokan = j.mulai ? mulai : waktu(patokanLama);
  const n = j.setiap;
  if (!Number.isSafeInteger(n) || n < 1 || !Number.isFinite(akhir) || akhir < mulai) return;

  let hasil: number | undefined;
  if (j.periode === "hari") {
    hasil = n === 1 ? akhir : patokan + Math.floor((akhir - patokan) / msHari / n) * n * msHari;
  } else if (j.periode === "minggu") {
    const senin = akhir - hariPekan(akhir) * msHari;
    const seninPatokan = patokan - hariPekan(patokan) * msHari;
    const jarak = (senin - seninPatokan) / (7 * msHari);
    const pekan = n === 1 ? senin : seninPatokan + Math.floor(jarak / n) * n * 7 * msHari;
    const pilihan = j.hari.map((h) => hari.indexOf(h)).filter((h) => h >= 0).sort((a, b) => b - a);
    const h = pilihan.find((i) => pekan + i * msHari <= akhir);
    if (h !== undefined) hasil = pekan + h * msHari;
    else if (pilihan[0] !== undefined) hasil = pekan + (pilihan[0] - n * 7) * msHari;
  } else if (j.periode === "bulan") {
    const bulanAkhir = nomorBulan(akhir);
    const bulanPatokan = nomorBulan(patokan);
    const awal = n === 1 ? bulanAkhir : bulanAkhir - ((bulanAkhir - bulanPatokan) % n + n) % n;
    // Kalender Gregorian berulang setiap 400 tahun.
    for (let i = 0; i < 4800; i++) {
      const bulan = awal - i * n;
      if (bulan < 1200 || tanggalBulan(bulan + 1, 0) < mulai) break;
      const t = dalamBulan(j, bulan);
      if (t <= akhir) { hasil = t; break; }
    }
  }
  return hasil !== undefined && Number.isFinite(hasil) && hasil >= mulai ? iso(hasil) : undefined;
}

export function jatuhJadwalOpname(j: JadwalOpname, tanggal: string) {
  return jadwalOpnameSampai(j, tanggal) === tanggal;
}

export function jadwalOpnameSebelum(j: JadwalOpname, tanggal: string) {
  return jadwalOpnameSampai(j, iso(waktu(tanggal) - msHari));
}

export function opnameTerlewat(j: JadwalOpname, tanggal: string, terakhir?: string | null) {
  const jatuh = jadwalOpnameSampai(j, tanggal);
  return jatuh && jatuh !== tanggal && (!terakhir || terakhir < jatuh) ? jatuh : undefined;
}

export function ringkasJadwalOpname(j: JadwalOpname) {
  const pada = j.periode === "minggu" ? j.hari.join(", ")
    : j.periode === "bulan" ? (j.bulanan === "tanggal" ? "tanggal " + j.tanggal : j.hari[0] + " " + j.urutan)
    : "";
  return `Setiap ${formatNumber(j.setiap)} ${j.periode}${pada ? " pada " + pada : ""}.`;
}

export type BarisOpnameHariIni = {
  jenis_item: "bahan" | "produk";
  item_id: string;
  nama: string;
  kategori: string | null;
  jadwal: JadwalOpname;
  terakhir: string | null;
  draf_nomor: string | null;
};

export type DataOpnameHariIni = {
  tanggal: string;
  baris: BarisOpnameHariIni[];
  draf: { id: string; nomor: string } | null;
};

const urutanStatus = { terlewat: 0, belum: 1, draf: 2, sudah: 3 } as const;
export type StatusOpnameHariIni = keyof typeof urutanStatus;
const urutanNama = new Intl.Collator("id", { sensitivity: "base" });

export function susunOpnameHariIni(data: DataOpnameHariIni, hari: string) {
  const hitung = { sudah: 0, draf: 0, belum: 0, terlewat: 0, target: 0 };
  const baris = data.baris.flatMap((r): (BarisOpnameHariIni & {
    status: StatusOpnameHariIni; jadwalTerlewat?: string;
  })[] => {
    // Jadwal Bahan Baku lama dapat berasal dari impor.
    if (!Array.isArray(r.jadwal.hari)) return [];
    const jatuh = jadwalOpnameSampai(r.jadwal, hari);
    const hariIni = jatuh === hari;
    const jadwalTerlewat = jatuh && !hariIni && (!r.terakhir || r.terakhir < jatuh) ? jatuh : undefined;
    if (!hariIni && !jadwalTerlewat) return [];
    if (hariIni) hitung.target++;
    const status = r.terakhir === hari ? "sudah" : r.draf_nomor ? "draf" : jadwalTerlewat ? "terlewat" : "belum";
    hitung[status]++;
    return [{ ...r, status, ...(jadwalTerlewat ? { jadwalTerlewat } : {}) }];
  });
  baris.sort((a, b) => urutanStatus[a.status] - urutanStatus[b.status] || urutanNama.compare(a.nama, b.nama));
  return { baris, hitung };
}
