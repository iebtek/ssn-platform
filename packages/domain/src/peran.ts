export const labelPeran = {
  owner: "Owner",
  manager: "Manager",
  hrd: "HRD",
  logistik: "Logistik",
  inventory: "Inventory",
} as const;
export type Peran = keyof typeof labelPeran;

export function normalisasiAlamat(alamat: string) {
  return alamat.trim().toLowerCase();
}
