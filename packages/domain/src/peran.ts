export const labelPeran = {
  owner: "Management",
  manager: "Manager",
  hrd: "HRD",
  logistik: "Logistik",
  inventory: "Inventory",
  purchasing: "Purchasing",
} as const;
export type Peran = keyof typeof labelPeran;

export function bolehKelolaPembelian(peran?: Peran) {
  return peran === "owner" || peran === "manager" || peran === "purchasing";
}

export function normalisasiAlamat(alamat: string) {
  return alamat.trim().toLowerCase();
}
