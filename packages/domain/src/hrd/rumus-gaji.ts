import { hitungJamAbsen, jamKerjaPadaTanggal, type JamKerjaAbsen } from "#domain/hrd/jam-absen";
import { nominalLemburGaji, tarifGajiBerlaku, tarifKaryawanKosong, type TarifGajiPeriode } from "#domain/hrd/tarif-gaji";

export type SkemaGaji =
  | "normal" | "probation" | "resign_baik_baik" | "dikeluarkan"
  | "resign_mendadak_tanpa_hak" | "resign_mendadak_sampai_sebulan" | "resign_mendadak_lebih_sebulan";

export type HariGaji = {
  tanggal: string;
  masuk: string | null;
  pulang: string | null;
  /** Durasi Outlet satu baris atau total menit segmen yang lolos validasi Sheet I. */
  durasiMajooMenit?: number;
  status: "sah" | "menunggu" | "ditolak";
  bandingLupaAbsen?: boolean;
  bandingTelat?: boolean;
  bandingPenolakan?: boolean;
  izinSebagian?: { masuk: string; pulang: string };
  lemburDisetujui?: boolean;
};

export type MasukanGajiBulanan = {
  bulan: string;
  karyawan: { id: string; outlet_id: string; jabatan: string; skema: SkemaGaji; tanggalKeluar?: string | null };
  tarif: TarifGajiPeriode;
  jamKerja: readonly JamKerjaAbsen[];
  dendaTelat: {
    jenjang: readonly { menit: number; nominal: number }[];
    lebih_dari: number;
    pengali: number;
  };
  parameter: {
    dasarJam: "aktual" | "standar";
    batasJam: number;
    ambangBulatJam: number;
    mulaiShiftMalam: string;
    ambangGandaAtribut: number;
    fraksiTf1Probation: number;
    fraksiDikeluarkan: number;
    fraksiMendadakSampaiSebulan: number;
    fraksiMendadakLebihSebulan: number;
  };
  hari: readonly HariGaji[];
  penyesuaian: {
    tanggalAtribut: readonly string[];
    rewardCheckpoint: number;
    bonus: number;
    selisihStok: number;
    potonganLain: number;
  };
};

function bulatRupiah(nilai: number) {
  const bulat = Math.round(Math.abs(nilai));
  return nilai < 0 && bulat !== 0 ? -bulat : bulat;
}

function jenjangTelat(menit: number, jenjang: MasukanGajiBulanan["dendaTelat"]["jenjang"]) {
  return jenjang.reduce<(typeof jenjang)[number] | null>((terpilih, langkah) =>
    menit >= langkah.menit && (!terpilih || langkah.menit > terpilih.menit) ? langkah : terpilih, null)
    ?.nominal ?? 0;
}

function hitungHarian(hari: HariGaji, jam: JamKerjaAbsen, parameter: MasukanGajiBulanan["parameter"]) {
  // Sheet mengeluarkan baris Tolak dari K, lalu Banding!O menambah satu hari pengganti.
  const gantiAbsenDitolak = hari.status === "ditolak" && hari.bandingLupaAbsen === true;
  const absen = {
    jam, masuk: gantiAbsenDitolak ? null : hari.masuk, pulang: gantiAbsenDitolak ? null : hari.pulang,
    durasiOutletMenit: gantiAbsenDitolak ? undefined : hari.durasiMajooMenit,
    izinSebagian: gantiAbsenDitolak ? undefined : hari.izinSebagian,
    lemburDisetujui: hari.lemburDisetujui,
    bandingTelat: hari.bandingTelat || (hari.masuk !== null && hari.masuk.slice(0, 5) >= parameter.mulaiShiftMalam),
    periksaTertunda: hari.status === "menunggu",
    ditolak: hari.status === "ditolak" && !hari.bandingPenolakan && !gantiAbsenDitolak,
    dasarJam: parameter.dasarJam, batasJam: parameter.batasJam, ambangBulatJam: parameter.ambangBulatJam,
  };

  const hasil = hitungJamAbsen({
    ...absen, banding: hari.bandingLupaAbsen ? "lupa_absen" : hari.bandingPenolakan ? "penolakan" : null,
  });
  if (hasil.hadir && jam.mode_lembur === "per_jam" && hari.bandingLupaAbsen && absen.masuk && absen.pulang) {
    // Keputusan 138: banding menentukan jam reguler, lembur tetap dihitung dari pasangan jam absen.
    hasil.menitLembur = hitungJamAbsen(absen).menitLembur;
  }
  if (hasil.hadir && jam.mode_lembur === "per_hari" && hasil.menitAktual !== null && hasil.menitAktual < 60) {
    // Absensi_Bersih I mengecualikan durasi pendek; V memakai batas jam ketika L kosong.
    hasil.jamDihitung = parameter.batasJam;
  }
  // Absensi_Bersih T/U memakai banding Telat (P), terpisah dari banding lupa absen (N) di V.
  return { ...hasil, menitTelatGaji: absen.bandingTelat ? 0 : hasil.menitTelat };
}

function hitungBulanan(masukan: MasukanGajiBulanan) {
  const { bulan, hari, karyawan, tarif, jamKerja, dendaTelat, parameter, penyesuaian } = masukan;
  if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(bulan) || tarif.periode !== bulan || !tarif.umum) {
    throw new Error("P53: tarif umum periode hitung belum tersedia.");
  }
  const tarifOrang = tarifGajiBerlaku(tarif.umum, tarif.per_karyawan[karyawan.id] ?? tarifKaryawanKosong, karyawan);
  const bulanHitung = bulan.slice(0, 7);
  const dalamPeriode = (tanggal: string) => tanggal.slice(0, 7) === bulanHitung;
  const tanggalDihitung = new Set<string>();

  let hadir = 0;
  let jamReguler = 0;
  let hariLembur = 0;
  let menitLemburCK = 0;
  let kejadianTelat = 0;
  let subtotalDendaTelat = 0;
  for (const baris of hari) {
    if (!dalamPeriode(baris.tanggal) || (karyawan.tanggalKeluar && baris.tanggal > karyawan.tanggalKeluar)) continue;
    if (tanggalDihitung.has(baris.tanggal)) throw new Error("P53: gabungkan absensi, izin, dan banding per tanggal.");
    tanggalDihitung.add(baris.tanggal);
    const jam = jamKerjaPadaTanggal(jamKerja, baris.tanggal);
    if (!jam) throw new Error("P53: jam kerja efektif belum tersedia.");
    const hasil = hitungHarian(baris, jam, parameter);
    if (!hasil.hadir) continue;
    hadir++;
    jamReguler += hasil.jamDihitung;
    hariLembur += jam.mode_lembur === "per_jam" ? Number(baris.lemburDisetujui === true) : hasil.hariLembur;
    menitLemburCK += hasil.menitLembur;
    const denda = jenjangTelat(hasil.menitTelatGaji, dendaTelat.jenjang);
    kejadianTelat += Number(denda > 0);
    subtotalDendaTelat += denda;
  }

  const gajiBruto = bulatRupiah(jamReguler * tarifOrang.tarif_jam);
  const dendaTelatRupiah = bulatRupiah(subtotalDendaTelat * (kejadianTelat > dendaTelat.lebih_dari ? dendaTelat.pengali : 1));
  const kejadianAtribut = tarifOrang.denda_atribut === null ? 0 : penyesuaian.tanggalAtribut.filter(dalamPeriode).length;
  const dendaAtribut = kejadianAtribut * (tarifOrang.denda_atribut ?? 0) * (kejadianAtribut > parameter.ambangGandaAtribut ? 2 : 1);
  const totalDenda = dendaTelatRupiah + dendaAtribut;
  const gajiPokokBersih = gajiBruto - totalDenda;

  const skemaTanpaTunjangan: Partial<Record<SkemaGaji, number>> = {
    dikeluarkan: parameter.fraksiDikeluarkan,
    resign_mendadak_tanpa_hak: 0,
    resign_mendadak_sampai_sebulan: parameter.fraksiMendadakSampaiSebulan,
    resign_mendadak_lebih_sebulan: parameter.fraksiMendadakLebihSebulan,
  };
  const fraksiPokokTf2 = skemaTanpaTunjangan[karyawan.skema];
  const berhakTunjangan = fraksiPokokTf2 === undefined ? 1 : 0;
  const probation = karyawan.skema === "probation";
  const fraksiTf1 = berhakTunjangan ? (probation ? parameter.fraksiTf1Probation : 1) : 0;
  const tf1 = bulatRupiah(gajiPokokBersih * fraksiTf1);
  const sisaGajiPokok = probation ? gajiPokokBersih - tf1 : bulatRupiah(gajiPokokBersih * (fraksiPokokTf2 ?? 0));

  const transport = berhakTunjangan * bulatRupiah(hadir * tarifOrang.transport_harian);
  const makan = berhakTunjangan * hadir * (tarifOrang.uang_makan_harian ?? 0);
  const tunjanganJabatan = berhakTunjangan * tarifOrang.tunjangan_jabatan;
  const tunjanganLembur = berhakTunjangan * nominalLemburGaji(tarifOrang, hariLembur, menitLemburCK);
  const setorTunai = berhakTunjangan * tarifOrang.setor_tunai;
  const rewardCheckpoint = berhakTunjangan * penyesuaian.rewardCheckpoint;
  const loyalitas = berhakTunjangan * tarifOrang.loyalitas;
  const { bonus, selisihStok, potonganLain } = penyesuaian;
  const tf2 = transport + makan + tunjanganJabatan + tunjanganLembur + setorTunai + rewardCheckpoint
    + loyalitas + bonus + sisaGajiPokok - selisihStok - potonganLain;

  return {
    skema: karyawan.skema,
    labelTunjangan: berhakTunjangan ? tarifOrang.label_tunjangan : null,
    komponen: {
      hadir, jamReguler, hariLembur, menitLemburCK, gajiBruto, kejadianTelat, dendaTelat: dendaTelatRupiah,
      kejadianAtribut, dendaAtribut, totalDenda, gajiPokokBersih, fraksiTf1, tf1, berhakTunjangan,
      transport, makan, tunjanganJabatan, tunjanganLembur, setorTunai, rewardCheckpoint, loyalitas,
      bonus, sisaGajiPokok, selisihStok, potonganLain, tf2, total: tf1 + tf2,
    },
  };
}

export type HasilGajiBulanan = ReturnType<typeof hitungBulanan>;
export type KomponenGajiBulanan = HasilGajiBulanan["komponen"];

export function hitungGajiOutlet(masukan: MasukanGajiBulanan): HasilGajiBulanan {
  const { karyawan, jamKerja } = masukan;
  if (karyawan.outlet_id === "00" || karyawan.outlet_id === "HO" || jamKerja.some(jam => jam.mode_lembur !== "per_hari")) {
    throw new Error("P53: masukan Outlet harus menggunakan jam kerja Outlet.");
  }
  return hitungBulanan(masukan);
}

export function hitungGajiCK(masukan: MasukanGajiBulanan): HasilGajiBulanan {
  const { karyawan, jamKerja } = masukan;
  if (karyawan.outlet_id !== "00" || jamKerja.some(jam => jam.mode_lembur !== "per_jam")) {
    throw new Error("P53: masukan CK harus menggunakan jam kerja CK.");
  }
  return hitungBulanan(masukan);
}
