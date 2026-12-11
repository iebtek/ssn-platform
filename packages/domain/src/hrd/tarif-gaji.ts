export type TarifOutlet = {
  tarif_jam: number;
  transport_harian: number;
  uang_makan_harian: number;
  lembur_harian: number;
  tunjangan_spv: number;
  tunjangan_wakil_spv: number;
  denda_atribut: number;
};

export type TarifCK = {
  tarif_jam: number;
  transport_harian: number;
  lembur_jam: number;
};

export type TarifUmumGaji = { outlet: TarifOutlet; ck: TarifCK };

export type TarifKaryawan = {
  tunjangan_khusus: number | null;
  label_tunjangan: string | null;
  loyalitas: number | null;
  setor_tunai_tetap: number | null;
  tarif_jam_khusus: number | null;
};

export type VersiTarifKaryawan = TarifKaryawan & { berlaku_mulai: string; revisi: number };

export type TarifGajiPeriode = {
  periode: string;
  umum: (TarifUmumGaji & { berlaku_mulai: string; revisi: number }) | null;
  per_karyawan: Record<string, VersiTarifKaryawan>;
};

export const tarifKaryawanKosong: TarifKaryawan = {
  tunjangan_khusus: null,
  label_tunjangan: null,
  loyalitas: null,
  setor_tunai_tetap: null,
  tarif_jam_khusus: null,
};

export function tarifGajiBerlaku(
  umum: TarifUmumGaji,
  khusus: TarifKaryawan,
  karyawan: { outlet_id: string; jabatan: string },
) {
  const ck = karyawan.outlet_id === "00";
  const dasar = ck ? umum.ck : umum.outlet;
  const tunjanganStandar = ck ? 0 : {
    SPV: umum.outlet.tunjangan_spv,
    "Wakil SPV": umum.outlet.tunjangan_wakil_spv,
  }[karyawan.jabatan] ?? 0;
  return {
    tarif_jam: khusus.tarif_jam_khusus ?? dasar.tarif_jam,
    transport_harian: dasar.transport_harian,
    uang_makan_harian: ck ? null : umum.outlet.uang_makan_harian,
    tunjangan_jabatan: khusus.tunjangan_khusus ?? tunjanganStandar,
    label_tunjangan: khusus.tunjangan_khusus !== null || tunjanganStandar > 0 ? khusus.label_tunjangan : null,
    loyalitas: khusus.loyalitas ?? 0,
    setor_tunai: khusus.setor_tunai_tetap ?? 0,
    denda_atribut: ck ? null : umum.outlet.denda_atribut,
    lembur_harian: umum.outlet.lembur_harian,
    lembur_jam_ck: ck ? umum.ck.lembur_jam : null,
  };
}

export function nominalLemburGaji(
  tarif: Pick<ReturnType<typeof tarifGajiBerlaku>, "lembur_harian" | "lembur_jam_ck">,
  hariDisetujui: number,
  menitCK: number,
) {
  // Kolom Z Sheet membulatkan bagian menit CK sebelum menjumlahkannya dengan nominal harian.
  return hariDisetujui * tarif.lembur_harian + Math.round(menitCK * (tarif.lembur_jam_ck ?? 0) / 60);
}
