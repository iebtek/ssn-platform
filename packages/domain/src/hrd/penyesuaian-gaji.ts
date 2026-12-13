export const kolomNominal = ["reward_checkpoint", "selisih_stok", "bonus", "potongan_lain"] as const;
export type KolomNominal = typeof kolomNominal[number];
export type JenisBagi = Extract<KolomNominal, "reward_checkpoint" | "selisih_stok">;
export type PenyesuaianGaji = Record<KolomNominal, number> & { catatan: string };
export type AnggotaBagi = { id: string; hari: number; berhakReward: boolean };

export const penyesuaianKosong: PenyesuaianGaji = {
  reward_checkpoint: 0, selisih_stok: 0, bonus: 0, potongan_lain: 0, catatan: "",
};
export const maksimumRupiah = 999_999_999_999;

export function rupiahValid(nilai: number) {
  return Number.isSafeInteger(nilai) && nilai >= 0 && nilai <= maksimumRupiah;
}

type NilaiTabel = Record<KolomNominal, number | string> & { catatan: string };

export function perluCatatan({ bonus, potongan_lain, catatan }: NilaiTabel) {
  return (Number(bonus) !== 0 || Number(potongan_lain) !== 0) && !catatan.trim();
}

export function penyesuaianTerisi(nilai: NilaiTabel) {
  return kolomNominal.some((kolom) => Number(nilai[kolom]) !== 0) || !!nilai.catatan.trim();
}

export function bagiPerOutlet(jenis: JenisBagi, total: number, tim: readonly AnggotaBagi[]) {
  if (!rupiahValid(total)) throw new RangeError("Total Outlet harus rupiah utuh dalam batas yang diizinkan.");
  const anggota = tim.filter(({ berhakReward }) => jenis === "selisih_stok" || berhakReward);
  const totalHari = anggota.reduce((n, orang) => n + BigInt(orang.hari), 0n);
  if (!totalHari) return anggota.map(({ id }) => ({ id, nominal: 0 }));

  let sisaRupiah = total;
  const hitungan = anggota.map(({ id, hari }, indeks) => {
    const pembilang = BigInt(total) * BigInt(hari);
    const nominal = Number(pembilang / totalHari);
    sisaRupiah -= nominal;
    return { id, indeks, nominal, sisa: pembilang % totalHari };
  });
  const urutanSisa = [...hitungan].sort((a, b) => a.sisa === b.sisa
    ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : a.sisa > b.sisa ? -1 : 1);
  for (const { indeks } of urutanSisa.slice(0, sisaRupiah)) hitungan[indeks].nominal++;
  return hitungan.map(({ id, nominal }) => ({ id, nominal }));
}

export function bagianAktual(bagian: ReturnType<typeof bagiPerOutlet>, manual: Readonly<Record<string, number>>) {
  return bagian.map(({ id, nominal }) => ({ id, nominal: manual[id] ?? nominal }));
}
