export const jamOutlet = {
  berlaku_mulai: "2026-01-01", jam_masuk: "09:45", jam_pulang: "21:45",
  toleransi_telat_menit: 5, batas_pulang_cepat_menit: 30, mode_lembur: "per_hari",
};

export const hariOutlet = (tanggal, masuk = "09:45", pulang = "21:45", tambahan = {}) =>
  ({ tanggal, masuk, pulang, status: "sah", ...tambahan });

export function masukanOutlet(tambahan = {}) {
  const bulan = tambahan.bulan ?? "2026-11-01";
  return {
    bulan,
    karyawan: { id: "UJI-OUT-01", outlet_id: "01", jabatan: "Staff", skema: "normal" },
    tarif: {
      periode: bulan,
      umum: {
        berlaku_mulai: bulan, revisi: 1,
        outlet: {
          tarif_jam: 4000, transport_harian: 4000, uang_makan_harian: 10000, lembur_harian: 10000,
          tunjangan_spv: 250000, tunjangan_wakil_spv: 150000, denda_atribut: 5000,
        },
        ck: { tarif_jam: 5000, transport_harian: 7500, lembur_jam: 6500 },
      },
      per_karyawan: {},
    },
    jamKerja: [jamOutlet],
    dendaTelat: { jenjang: [{ menit: 6, nominal: 5000 }, { menit: 21, nominal: 25000 }], lebih_dari: 5, pengali: 2 },
    parameter: {
      dasarJam: "aktual", batasJam: 12, ambangBulatJam: 11.5, mulaiShiftMalam: "20:00",
      ambangGandaAtribut: 5, fraksiTf1Probation: 0.7, fraksiDikeluarkan: 0.5,
      fraksiMendadakSampaiSebulan: 0.5, fraksiMendadakLebihSebulan: 0.75,
    },
    hari: [],
    penyesuaian: { tanggalAtribut: [], rewardCheckpoint: 0, bonus: 0, selisihStok: 0, potonganLain: 0 },
    ...tambahan,
  };
}

// Hitung pembanding dari kolom J–AI Rekap_Gaji dengan angka fiktif.
export const acuanOutletNormal = {
  hadir: 4, jamReguler: 45, hariLembur: 1, menitLemburCK: 0,
  gajiBruto: 180000, kejadianTelat: 1, dendaTelat: 25000,
  kejadianAtribut: 1, dendaAtribut: 5000, totalDenda: 30000,
  gajiPokokBersih: 150000, fraksiTf1: 1, tf1: 150000, berhakTunjangan: 1,
  transport: 16000, makan: 40000, tunjanganJabatan: 0, tunjanganLembur: 10000,
  setorTunai: 1200, rewardCheckpoint: 2000, loyalitas: 1300, bonus: 3000, sisaGajiPokok: 0,
  selisihStok: 4000, potonganLain: 5000, tf2: 64500, total: 214500,
};

export function outletNormal() {
  const masukan = masukanOutlet({
    hari: [
      hariOutlet("2026-11-01", "09:50", "21:20"),
      hariOutlet("2026-11-02", "10:06"),
      hariOutlet("2026-11-03", "11:00", "20:00", {
        izinSebagian: { masuk: "11:00", pulang: "20:00" }, lemburDisetujui: true,
      }),
      hariOutlet("2026-11-04", "09:45", "21:45", { bandingLupaAbsen: true }),
      hariOutlet("2026-11-05", "09:45", "21:45", { status: "menunggu" }),
      hariOutlet("2026-11-06", "09:45", "21:45", { status: "ditolak" }),
      hariOutlet("2026-12-01"),
    ],
    penyesuaian: {
      tanggalAtribut: ["2026-11-02", "2026-12-01"], rewardCheckpoint: 2000,
      bonus: 3000, selisihStok: 4000, potonganLain: 5000,
    },
  });
  masukan.tarif.per_karyawan["UJI-OUT-01"] = {
    berlaku_mulai: masukan.bulan, revisi: 2, tarif_jam_khusus: null, tunjangan_khusus: null,
    label_tunjangan: null, loyalitas: 1300, setor_tunai_tetap: 1200,
  };
  return masukan;
}

export const jamCKLama = {
  berlaku_mulai: "2026-01-01", jam_masuk: "07:30", jam_pulang: "15:30",
  toleransi_telat_menit: 5, batas_pulang_cepat_menit: 0, mode_lembur: "per_jam",
};
export const jamCKBaru = {
  ...jamCKLama, berlaku_mulai: "2026-11-17", jam_masuk: "07:00", jam_pulang: "15:00",
};
export const hariCK = (tanggal, masuk, pulang, tambahan = {}) =>
  ({ tanggal, masuk, pulang, status: "sah", ...tambahan });

export function masukanCK(tambahan = {}) {
  return masukanOutlet({
    karyawan: { id: "UJI-CK-01", outlet_id: "00", jabatan: "Staff", skema: "normal" },
    jamKerja: [jamCKBaru, jamCKLama],
    ...tambahan,
  });
}

// Reguler CK 8 + 8 + 8 + 7,0167 jam. Menit lembur 30 + 14 + 240.
// Rekap_Gaji Z: 1 hari × Rp10.000 + ROUND(284 / 60 × Rp6.500).
export const acuanCKNormal = {
  hadir: 4, jamReguler: 31.0167, hariLembur: 1, menitLemburCK: 284,
  gajiBruto: 158216, kejadianTelat: 1, dendaTelat: 5000,
  kejadianAtribut: 0, dendaAtribut: 0, totalDenda: 5000,
  gajiPokokBersih: 153216, fraksiTf1: 1, tf1: 153216, berhakTunjangan: 1,
  transport: 30000, makan: 0, tunjanganJabatan: 23000, tunjanganLembur: 40767,
  setorTunai: 700, rewardCheckpoint: 0, loyalitas: 1200, bonus: 0, sisaGajiPokok: 0,
  selisihStok: 0, potonganLain: 0, tf2: 95667, total: 248883,
};

export function ckNormal() {
  const masukan = masukanCK({
    hari: [
      hariCK("2026-11-16", "07:30", "16:00"),
      hariCK("2026-11-17", "07:16", "15:30", { lemburDisetujui: true }),
      hariCK("2026-11-18", "06:50", "20:00"),
      hariCK("2026-11-19", "07:00", "14:01"),
    ],
  });
  masukan.penyesuaian.tanggalAtribut = ["2026-11-17"];
  masukan.tarif.per_karyawan["UJI-CK-01"] = {
    berlaku_mulai: masukan.bulan, revisi: 2, tarif_jam_khusus: 5101, tunjangan_khusus: 23000,
    label_tunjangan: "Koordinator CK Uji", loyalitas: 1200, setor_tunai_tetap: 700,
  };
  return masukan;
}

export function periodeUjiGajiFiktif() {
  const periodeKedua = masukanOutlet({ bulan: "2026-12-01" });
  periodeKedua.penyesuaian.potonganLain = 1500;
  const acuanTanpaAbsen = {
    ...Object.fromEntries(Object.keys(acuanOutletNormal).map(komponen => [komponen, 0])),
    fraksiTf1: 1, berhakTunjangan: 1, potonganLain: 1500, tf2: -1500, total: -1500,
  };
  return [{
    bulan: "2026-11-01",
    masukan: [outletNormal(), ckNormal()],
    acuan: [
      { id: "UJI-OUT-01", komponen: { ...acuanOutletNormal } },
      { id: "UJI-CK-01", komponen: { ...acuanCKNormal } },
    ],
  }, {
    bulan: periodeKedua.bulan,
    masukan: [periodeKedua],
    acuan: [{ id: periodeKedua.karyawan.id, komponen: acuanTanpaAbsen }],
  }];
}
