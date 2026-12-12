export const HARI_JADWAL = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export type AmbangOrang = { omzet: number; orang: number };
export type OmzetHarian = { outlet_id: string; tanggal: string; omzet: number };

export const TANGGA_AWAL: readonly AmbangOrang[] = [
  { omzet: 0, orang: 3 },
  { omzet: 1_700_000, orang: 4 },
  { omzet: 2_400_000, orang: 5 },
  { omzet: 3_200_000, orang: 6 },
  { omzet: 4_000_000, orang: 7 },
  { omzet: 4_900_000, orang: 8 },
  { omzet: 7_100_000, orang: 9 },
];

export function validasiTangga(tangga: readonly AmbangOrang[], pengali: number) {
  if (tangga[0]?.omzet !== 0) return "Ambang pertama harus Rp0.";
  let sebelumnya = -1;
  let orangSebelumnya = 0;
  for (const { omzet, orang } of tangga) {
    if (!Number.isSafeInteger(omzet) || omzet <= sebelumnya) {
      return "Ambang omzet harus berupa rupiah utuh, naik berurutan, dan berbeda.";
    }
    if (!Number.isInteger(orang) || orang < orangSebelumnya || orang < 1 || orang > 9) {
      return "Jumlah orang harus antara 1 dan 9 dan tidak boleh turun.";
    }
    sebelumnya = omzet;
    orangSebelumnya = orang;
  }
  if (tangga.length > 10) return "Tangga maksimal 10 baris.";
  if (!(pengali >= 1 && pengali <= 10 && Number((pengali * 100).toFixed(8)) % 1 === 0)) {
    return "Pengali tanggal merah antara 1 dan 10, dengan maksimal dua angka desimal.";
  }
  return undefined;
}

export function orangDariOmzet(omzet: number, tangga: readonly AmbangOrang[]) {
  for (let i = tangga.length - 1; i >= 0; i--) {
    if (omzet >= tangga[i].omzet) return tangga[i].orang;
  }
  return null;
}

export function bulanAcuanJadwal(bulanTarget: string) {
  const tanggal = new Date(bulanTarget.slice(0, 7) + "-01T00:00:00Z");
  tanggal.setUTCMonth(tanggal.getUTCMonth() - 1);
  return tanggal.toISOString().slice(0, 7);
}

function indeksHari(tanggal: string) {
  return (new Date(tanggal + "T00:00:00Z").getUTCDay() + 6) % 7;
}

export function kebutuhanPerHari({
  bulanTarget, outlet, omzet, abaikan, tanggalMerah, tangga,
}: {
  bulanTarget: string;
  outlet: readonly string[];
  omzet: readonly OmzetHarian[];
  abaikan: readonly string[];
  tanggalMerah: readonly string[];
  tangga: readonly AmbangOrang[];
}) {
  const bulanAcuan = bulanAcuanJadwal(bulanTarget);
  const tanggalKeluar = new Set([...abaikan, ...tanggalMerah]);
  const perOutlet = new Map(outlet.filter((id) => id !== "00" && id !== "HO").map((id) =>
    [id, HARI_JADWAL.map(() => ({ jumlah: 0, totalSen: 0 }))]));
  for (const baris of omzet) {
    if (!baris.tanggal.startsWith(bulanAcuan + "-") || tanggalKeluar.has(baris.tanggal) || baris.omzet <= 0) continue;
    const acuan = perOutlet.get(baris.outlet_id)?.[indeksHari(baris.tanggal)];
    if (!acuan) continue;
    acuan.jumlah++;
    acuan.totalSen += Math.round(baris.omzet * 100);
  }

  return Array.from(perOutlet, ([outlet_id, hari]) => ({
    outlet_id,
    hari: hari.map(({ jumlah, totalSen }) => {
      const rataOmzet = jumlah ? totalSen / (jumlah * 100) : null;
      return { rataOmzet, orang: rataOmzet === null ? null : orangDariOmzet(rataOmzet, tangga) };
    }),
  }));
}

export function kebutuhanPadaTanggal({
  tanggal, hari, tanggalMerah, tangga, pengali,
}: {
  tanggal: string;
  hari: readonly { rataOmzet: number | null; orang: number | null }[];
  tanggalMerah: readonly string[];
  tangga: readonly AmbangOrang[];
  pengali: number;
}) {
  const acuan = hari[indeksHari(tanggal)];
  if (acuan?.rataOmzet == null) return null;
  if (!tanggalMerah.includes(tanggal)) return acuan.orang;
  const omzetMerah = acuan.rataOmzet * Math.round(pengali * 100) / 100;
  return orangDariOmzet(omzetMerah, tangga);
}
