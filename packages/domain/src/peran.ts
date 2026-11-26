export const labelPeran = {
  owner: "Owner",
  manager: "Manager",
  inventory: "Inventory",
  ppic: "PPIC",
} as const;
export type Peran = keyof typeof labelPeran;

export function normalisasiAlamat(alamat: string) {
  return alamat.trim().toLowerCase();
}
