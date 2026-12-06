export const terminSupplier = [0, 1, 2, 3] as const;
export const kategoriWalletBawaan = "Bahan Pasar dan Bahan";

export function labelTermin(hari: number) {
  return hari === 0 ? "Tunai" : hari + " hari";
}

export function hariTerhadapJatuhTempo(jatuhTempo: string, hariIni: string) {
  return (Date.parse(jatuhTempo) - Date.parse(hariIni)) / 86_400_000;
}

export function ringkasJatuhTempo(faktur: readonly { jatuhTempo?: string | null; total: number }[], hariIni: string) {
  const jumlah = [0, 0, 0];
  let total = 0;
  for (const { jatuhTempo, total: nilai } of faktur) {
    if (!jatuhTempo) continue;
    const hari = hariTerhadapJatuhTempo(jatuhTempo, hariIni);
    if (!Number.isFinite(hari) || hari > 1) continue;
    jumlah[hari < 0 ? 0 : hari === 0 ? 1 : 2]++;
    total += nilai;
  }
  return { jumlah, total };
}
