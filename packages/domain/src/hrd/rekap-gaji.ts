import { hitungGajiUntukRekap, type HariGaji, type HasilGajiBulanan, type MasukanGajiBulanan } from "#domain/hrd/kontrak-gaji";
import { kelayakanGaji, periodeGaji, skemaGajiPeriode, type TahapBayarGaji } from "#domain/hrd/periode-gaji";
import { hitungHarianGaji } from "#domain/hrd/rumus-gaji";
import type { VersiPayslip } from "#domain/hrd/payslip";
import type { HariRekapAbsen } from "#domain/hrd/rekap-absen";

// catatan dan selisihDibagi hanya keterangan slip.
type Penyesuaian = Omit<MasukanGajiBulanan["penyesuaian"], "tanggalAtribut"> & { catatan?: string; selisihDibagi?: boolean };
type HariSumber = HariRekapAbsen & { durasi: number | null; atribut?: string[]; atribut_lama?: string[]; koreksi_tf2?: boolean };
type KaryawanSumber = {
  id: string; nama: string; outlet_id: string; outlet: string; jabatan: string;
  tanggal_tercatat: string | null; tanggal_keluar: string | null; tampil_di_web: boolean;
  wajib_absen: boolean; skema_manual: string | null; jenis_resign: string | null;
  absen_lebih_baru?: boolean; hari: HariSumber[]; penyesuaian: Penyesuaian;
};
export type SumberGaji = {
  orang: KaryawanSumber[];
  tarif: MasukanGajiBulanan["tarif"];
  denda: MasukanGajiBulanan["dendaTelat"] | null;
  temuan: { perluDicek: number; fotoBelum: number; bandingMenunggu: number; izinMenunggu: number };
};
export type IdentitasGaji = Pick<KaryawanSumber, "id" | "nama" | "outlet_id" | "outlet" | "jabatan">;
type NominalGaji = { tf1: number | null; tf2: number | null; total: number | null };
// Keterangan tampilan slip. Tidak dipakai hitungan; slip yang terbit sebelum P58-B tidak memilikinya.
export type RincianSlip = {
  jamKerja: string[];
  aturanTelat: { lebihDari: number; pengali: number };
  telat: { tanggal: string; menit: number; masuk: string | null; denda: number; dibatalkan: boolean }[];
  catatan?: string;
  selisihDibagi?: boolean;
};
export type HasilPegawai = IdentitasGaji & {
  hasil: HasilGajiBulanan | null;
  alasan: string | null;
  terlambat: { tanggal: string; menit: number }[];
  rincianSlip?: RincianSlip;
  koreksiTf2?: number;
  riwayatTransfer?: boolean;
  nominalTercatat?: NominalGaji;
  tf1Dibekukan?: boolean;
};
type BarisSnapshotGaji = Omit<HasilPegawai, "nominalTercatat"> & { nominalHitung?: NominalGaji | null };
export type SnapshotGaji = {
  bulan: string;
  orang: BarisSnapshotGaji[];
  temuan: SumberGaji["temuan"] & { absenKosong: number };
  tidakTampil: string[];
};
export type TransferResmi = TahapBayarGaji & { karyawan_id: string; tahap: 1 | 2 };
export type OverlayGaji = {
  bayar: TransferResmi[];
  tf1Beku: Record<string, number>;
  slip: Record<string, VersiPayslip>;
  seblak: { voucher: number; selesai: number } | null;
};
export type PegawaiTersaji = HasilPegawai & {
  nominal: NominalGaji | null;
  ringkasanHadir: number | null;
  bolehRinci: boolean;
};
export type PeriodeGajiTersaji = Omit<SnapshotGaji, "orang"> & OverlayGaji & {
  orang: PegawaiTersaji[]; ditutup: string | null; tanda: string | null;
};

const parameterP53: MasukanGajiBulanan["parameter"] = {
  dasarJam: "aktual", batasJam: 12, ambangBulatJam: 11.5, mulaiShiftMalam: "20:00", ambangGandaAtribut: 5,
  fraksiTf1Probation: 0.7, fraksiDikeluarkan: 0.5, fraksiMendadakSampaiSebulan: 0.5, fraksiMendadakLebihSebulan: 0.75,
};

export function tarifAtributDariSlip(slip: VersiPayslip): number | undefined {
  const { kejadianAtribut, dendaAtribut } = slip.isi.hasil?.komponen ?? {};
  if (typeof kejadianAtribut !== "number" || !Number.isSafeInteger(kejadianAtribut) || kejadianAtribut <= 0
    || typeof dendaAtribut !== "number" || !Number.isSafeInteger(dendaAtribut) || dendaAtribut < 0) return;
  const pengali = kejadianAtribut > parameterP53.ambangGandaAtribut ? 2 : 1;
  const tarif = dendaAtribut / (kejadianAtribut * pengali);
  if (Number.isSafeInteger(tarif)) return tarif;
}

function hariHitung(baris: HariSumber): HariGaji {
  const setuju = new Set(baris.banding.filter((item) => item.status === "Disetujui").map((item) => item.rincian));
  return {
    tanggal: baris.tanggal, masuk: baris.masuk, pulang: baris.pulang,
    durasiMajooMenit: baris.durasi !== null && baris.durasi <= 960 ? baris.durasi : undefined,
    status: baris.perlu_dicek ? "menunggu" : baris.penolakan ? "ditolak" : "sah",
    bandingLupaAbsen: setuju.has("lupa_absen"), bandingTelat: setuju.has("telat"),
    izinSebagian: baris.izin_sebagian ?? undefined, lemburDisetujui: baris.lembur,
  };
}

export function siapkanRekapGaji(bulan: string, sumber: SumberGaji,
  overlay: Pick<OverlayGaji, "bayar" | "tf1Beku"> = { bayar: [], tf1Beku: {} },
  mode: "aktif" | "pembanding-slip-lama" = "aktif",
  tarifAtributHistoris?: ReadonlyMap<string, number>): SnapshotGaji {
  const penerima = new Set([...Object.keys(overlay.tf1Beku), ...overlay.bayar.map((t) => t.karyawan_id)]);
  const periode = periodeGaji(bulan);
  const perOrang = sumber.orang.map((k) => {
    const hari = k.hari.map((baris) => {
      const masukan = hariHitung(baris);
      const nilai = baris.jam && hitungHarianGaji(masukan, baris.jam, parameterP53);
      return { baris, masukan, nilai };
    });
    const sah = hari.filter(({ nilai }) => nilai?.hadir).map(({ baris }) => baris.tanggal).sort();
    return { k, hari, absenSahTerakhir: sah.at(-1) ?? null };
  });
  const sahTerakhir = perOrang.flatMap((k) => k.absenSahTerakhir ? [k.absenSahTerakhir] : []).sort().at(-1) ?? null;
  const orang: BarisSnapshotGaji[] = [];
  const tidakTampil: string[] = [];
  for (const { k, hari, absenSahTerakhir } of perOrang) {
    const layak = kelayakanGaji({ ...k, absenSahTerakhir }, periode, sahTerakhir);
    if (layak.tidakTampil && !k.absen_lebih_baru) tidakTampil.push(k.id);
    const riwayatTransfer = !layak.masukRekap && penerima.has(k.id);
    if (!layak.masukRekap && !riwayatTransfer) continue;
    const skema = skemaGajiPeriode(k, periode.akhir);
    const terlambat = hari.flatMap(({ baris, nilai }) => nilai && nilai.menitTelatGaji > 0
      ? [{ tanggal: baris.tanggal, menit: nilai.menitTelatGaji }] : []);
    const data: BarisSnapshotGaji = { id: k.id, nama: k.nama, outlet_id: k.outlet_id, outlet: k.outlet,
      jabatan: k.jabatan, hasil: null, alasan: null, terlambat };
    if (riwayatTransfer) {
      data.riwayatTransfer = true;
      data.alasan = "Tercatat karena ada transfer resmi atau TF 1 beku";
    } else if (!skema) data.alasan = "Skema gaji perlu diperiksa";
    else if (!sumber.tarif.umum || !sumber.denda || hari.some(({ baris }) => !baris.jam)) {
      data.alasan = "Tarif atau pengaturan jam belum tersedia";
    } else {
      const tarifLama = tarifAtributHistoris?.get(k.id);
      const tarif = mode === "pembanding-slip-lama" && tarifLama !== undefined
        ? { ...sumber.tarif, umum: { ...sumber.tarif.umum,
          outlet: { ...sumber.tarif.umum.outlet, denda_atribut: tarifLama } } }
        : sumber.tarif;
      const masukan: MasukanGajiBulanan = {
        bulan, tarif, parameter: parameterP53, dendaTelat: sumber.denda,
        karyawan: { id: k.id, outlet_id: k.outlet_id, jabatan: k.jabatan, tanggalKeluar: k.tanggal_keluar, skema },
        jamKerja: hari.flatMap(({ baris }) => baris.jam ? [{ ...baris.jam, berlaku_mulai: baris.tanggal }] : []),
        hari: hari.map(({ masukan }) => masukan),
        penyesuaian: { ...k.penyesuaian, tanggalAtribut: mode === "pembanding-slip-lama"
          ? hari.flatMap(({ baris, nilai }) => nilai?.hadir
            ? (baris.atribut_lama ?? baris.atribut ?? []).map(() => baris.tanggal) : [])
          : [] },
      };
      data.hasil = hitungGajiUntukRekap(masukan);
      const { catatan, selisihDibagi } = k.penyesuaian;
      data.rincianSlip = { ...rincianSlip(hari, k.tanggal_keluar, masukan),
        ...(catatan ? { catatan } : {}), ...(selisihDibagi ? { selisihDibagi } : {}) };
      const koreksi = new Set(hari.filter(({ baris }) => baris.koreksi_tf2).map(({ baris }) => baris.tanggal));
      if (koreksi.size) {
        const sebelum = hitungGajiUntukRekap({ ...masukan,
          hari: masukan.hari.map((h) => koreksi.has(h.tanggal)
            ? { ...h, status: "ditolak", bandingLupaAbsen: false } : h),
          penyesuaian: { ...masukan.penyesuaian, tanggalAtribut: masukan.penyesuaian.tanggalAtribut.filter((t) => !koreksi.has(t)) },
        });
        data.koreksiTf2 = data.hasil.komponen.tf1 - sebelum.komponen.tf1;
      }
    }
    orang.push(data);
  }
  return { bulan, orang, tidakTampil, temuan: { ...sumber.temuan,
    absenKosong: perOrang.filter(({ hari }) => hari.some(({ baris, nilai }) =>
      !!baris.bagian_kosong && baris.bagian_kosong !== "keduanya" && !nilai?.hadir
      && !baris.banding.some(({ status }) => status !== "Ditolak"))).length } };
}

function rincianSlip(hari: { baris: HariSumber; masukan: HariGaji; nilai: ReturnType<typeof hitungHarianGaji> | null }[],
  tanggalKeluar: string | null, masukan: MasukanGajiBulanan): RincianSlip {
  const dihitung = hari.filter(({ baris }) => !tanggalKeluar || baris.tanggal <= tanggalKeluar);
  const jam = (waktu: string) => waktu.slice(0, 5).replace(":", ".");
  return {
    jamKerja: [...new Set(dihitung.flatMap(({ baris, nilai }) =>
      nilai?.hadir && baris.jam ? [jam(baris.jam.jam_masuk) + "–" + jam(baris.jam.jam_pulang)] : []))],
    aturanTelat: { lebihDari: masukan.dendaTelat.lebih_dari, pengali: masukan.dendaTelat.pengali },
    telat: dihitung.flatMap(({ baris, masukan: h, nilai }) => {
      if (!nilai?.hadir) return [];
      const dibatalkan = h.bandingTelat === true && nilai.menitTelatGaji === 0;
      const menit = dibatalkan
        ? hitungHarianGaji({ ...h, bandingTelat: false }, baris.jam!, parameterP53).menitTelatGaji : nilai.menitTelatGaji;
      if (!menit) return [];
      // Denda satu hari dari rumus resmi, tanpa pengali bulanan.
      const denda = dibatalkan ? 0 : hitungGajiUntukRekap({ ...masukan, hari: [h],
        dendaTelat: { ...masukan.dendaTelat, pengali: 1 } }).komponen.dendaTelat;
      return [{ tanggal: baris.tanggal, menit, masuk: h.masuk && jam(h.masuk), denda, dibatalkan }];
    }),
  };
}

function hitungNominalRekap(orang: BarisSnapshotGaji, tf1Beku?: number): NominalGaji | null {
  const komponen = orang.hasil?.komponen;
  if (!komponen && tf1Beku === undefined) return null;

  const tf1 = tf1Beku ?? komponen?.tf1 ?? null;
  const tf2 = komponen ? komponen.tf2 + (tf1Beku === undefined ? 0 : orang.koreksiTf2 ?? 0) : null;
  return { tf1, tf2, total: tf1 === null || tf2 === null ? null : tf1 + tf2 };
}

export function bekukanRekapGaji(snapshot: SnapshotGaji, tf1Beku: OverlayGaji["tf1Beku"]): SnapshotGaji {
  return { ...snapshot, orang: snapshot.orang.map((orang) => ({
    ...orang, nominalHitung: hitungNominalRekap(orang, tf1Beku[orang.id]),
    tf1Dibekukan: Object.hasOwn(tf1Beku, orang.id) || undefined,
  })) };
}

export function tampilkanRekap(snapshot: SnapshotGaji, overlay: OverlayGaji, ditutup: string | null, tanda: string | null): PeriodeGajiTersaji {
  const orang = snapshot.orang.map((o) => {
    // Snapshot uji lama bisa berisi nominalTercatat dari transaksi. Bacaan
    // riwayat hanya memakai nominalHitung atau komponen P53 yang tersimpan.
    const nominal = ditutup && o.nominalHitung !== undefined ? o.nominalHitung
      : hitungNominalRekap(o, ditutup ? undefined : overlay.tf1Beku[o.id]);
    const { id, nama, outlet_id, outlet, jabatan, hasil, alasan, terlambat, rincianSlip, koreksiTf2, riwayatTransfer } = o;
    return { id, nama, outlet_id, outlet, jabatan, hasil, alasan, terlambat, rincianSlip, koreksiTf2, riwayatTransfer,
      tf1Dibekukan: (ditutup ? o.tf1Dibekukan : Object.hasOwn(overlay.tf1Beku, id)) || undefined,
      nominalTercatat: nominal ?? undefined, nominal, ringkasanHadir: hasil?.komponen.hadir ?? null, bolehRinci: true };
  });
  return { ...snapshot, ...overlay, ditutup, tanda, orang };
}

export function batasiRincian(data: PeriodeGajiTersaji, peran: string): PeriodeGajiTersaji {
  if (peran !== "manager") return data;
  return {
    ...data,
    bayar: data.bayar.map((t) => ({ ...t, nominal: undefined })),
    orang: data.orang.map((o) => ({ ...o, hasil: null, terlambat: [], rincianSlip: undefined, koreksiTf2: undefined,
      bolehRinci: false })),
  };
}

