export const tanggal = (iso: string) => new Date(iso + "T00:00:00Z");
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const hariIni = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
export const setelah = (awal: string, hari: number) => {
  const d = tanggal(awal);
  d.setUTCDate(d.getUTCDate() + hari);
  return iso(d);
};
export const bulan = (awal: string, selisih: number) => {
  const d = tanggal(awal.slice(0, 7) + "-01");
  d.setUTCMonth(d.getUTCMonth() + selisih);
  return iso(d);
};
export const urutHari = (d: string) => (tanggal(d).getUTCDay() + 6) % 7;
