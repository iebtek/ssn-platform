import type { HasilGajiBulanan } from "#domain/hrd/rumus-gaji";
import type { HasilPegawai, PegawaiTersaji } from "#domain/hrd/rekap-gaji";

export type IsiPayslip = HasilPegawai & {
  mode?: "Outlet" | "CK";
  tanggalTf1?: string | null;
  tanggalTf2?: string | null;
  dasarKoreksiTf2?: number;
  rincianTf1Beku?: Pick<HasilGajiBulanan["komponen"], "gajiBruto" | "dendaTelat" | "dendaAtribut" | "gajiPokokBersih" | "tf1">;
};

export type VersiPayslip = { versi: number; terbit_pada: string; isi: IsiPayslip };

export function bekukanPayslip(orang: PegawaiTersaji): IsiPayslip | null {
  const { id, nama, outlet_id, outlet, jabatan, hasil, alasan, terlambat, rincianSlip, koreksiTf2, nominal,
    tf1Dibekukan } = orang;
  if (!orang.bolehRinci || orang.riwayatTransfer || !hasil || !nominal) return null;
  return { id, nama, outlet_id, outlet, jabatan, hasil, alasan, terlambat, rincianSlip, koreksiTf2,
    nominalTercatat: nominal, tf1Dibekukan, mode: outlet_id === "00" ? "CK" : "Outlet" };
}

export function isiTemplatPayslip(templat: string, nilai: Record<"nama" | "periode" | "tautan", string>) {
  return templat.replace(/\{(nama|periode|tautan)\}/g, (_, kunci: keyof typeof nilai) => nilai[kunci]);
}
