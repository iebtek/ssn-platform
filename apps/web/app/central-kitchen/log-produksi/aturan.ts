export type RiwayatBatch = {
  hasil: number;
  batch: number;
  lolos: boolean;
  sesuai: boolean;
};

export function baseline(riwayat: readonly RiwayatBatch[], realAwal?: number, standar?: number) {
  const tren = riwayat.filter((r) => r.lolos && r.sesuai && r.batch > 0 && r.hasil > 0)
    .slice(0, 5).map((r) => r.hasil / r.batch).sort((a, b) => a - b);
  if (tren.length >= 3) {
    const tengah = Math.floor(tren.length / 2);
    return { nilai: (tren[tengah] + tren[Math.ceil(tren.length / 2) - 1]) / 2, sumber: "Tren" };
  }
  if (realAwal && realAwal > 0) return { nilai: realAwal, sumber: "Real awal" };
  if (standar && standar > 0) return { nilai: standar, sumber: "Standar" };
  return undefined;
}

export function waste(hasil: number, batch: number, pembanding?: number, standar?: number) {
  const acuan = pembanding && pembanding > 0 ? pembanding * batch : undefined;
  const selisih = acuan === undefined ? undefined : acuan - hasil;
  return {
    selisihStandar: standar && standar > 0 ? hasil - standar * batch : undefined,
    waste: selisih,
    persen: acuan && selisih !== undefined ? selisih / acuan * 100 : undefined,
  };
}
