export const labelPeran = {
  owner: "Owner",
  manager: "Manager",
  hrd: "HRD",
  logistik: "Logistik",
  inventory: "Inventory",
  purchasing: "Purchasing",
  finance: "Finance",
} as const;
export type Peran = keyof typeof labelPeran;

export function bolehKelolaPembelian(peran?: Peran) {
  return peran === "owner" || peran === "manager" || peran === "purchasing";
}

export function bolehBayarSupplier(peran?: Peran) {
  return peran === "owner" || peran === "manager" || peran === "finance";
}

export function normalisasiAlamat(alamat: string) {
  return alamat.trim().toLowerCase();
}
