export const tabTransfer = [
  { id: "tf1", label: "Gaji TF 1" },
  { id: "tf2", label: "Gaji TF 2" },
  { id: "freelance", label: "Freelance" },
  { id: "seblak_berkah", label: "Seblak Berkah" },
  { id: "kompensasi", label: "Kompensasi" },
] as const;
export type TabTransfer = typeof tabTransfer[number]["id"];

export function peranTransfer(peran: string | undefined) {
  const catat = peran === "owner" || peran === "finance";
  const batal = peran === "owner" || peran === "manager";
  return { baca: catat || batal, catat, batal };
}

export function biayaAdminTransfer(nilai: number) {
  return Number.isSafeInteger(nilai) && nilai >= 0;
}

export function perluTindakanTransfer(dibayar: boolean, statusWallet: string | null) {
  return !dibayar || statusWallet === "gagal" || statusWallet === "gagal_hapus" || statusWallet === "hapus_manual";
}
