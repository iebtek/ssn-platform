import { hitungGajiUntukRekap, type HasilGajiBulanan, type MasukanGajiBulanan } from "#domain/hrd/kontrak-gaji";
import { kelayakanGaji, periodeGaji, skemaGajiPeriode, type TahapBayarGaji } from "#domain/hrd/periode-gaji";
import { nilaiHariAbsen, type HariRekapAbsen } from "#domain/hrd/rekap-absen";

type Penyesuaian = Omit<MasukanGajiBulanan["penyesuaian"], "tanggalAtribut">;
type HariSumber = HariRekapAbsen & { durasi: number | null; atribut: string[]; koreksi_tf2?: boolean };
type KaryawanSumber = {
  id: string; nama: string; outlet_id: string; outlet: string; jabatan: string;
  tanggal_tercatat: string | null; tanggal_keluar: string | null; tampil_di_web: boolean;
  wajib_absen: boolean; skema_manual: string | null; jenis_resign: string | null;
  hari: HariSumber[]; penyesuaian: Penyesuaian;
};
export type SumberGaji = {
  orang: KaryawanSumber[];
  tarif: MasukanGajiBulanan["tarif"];
  denda: MasukanGajiBulanan["dendaTelat"] | null;
  temuan: { perluDicek: number; fotoBelum: number; bandingMenunggu: number; izinMenunggu: number };
};
export type IdentitasGaji = Pick<KaryawanSumber, "id" | "nama" | "outlet_id" | "outlet" | "jabatan">;
export type HasilPegawai = IdentitasGaji & {
  hasil: HasilGajiBulanan | null;
  alasan: string | null;
  terlambat: { tanggal: string; menit: number }[];
  koreksiTf2?: number;
};
export type SnapshotGaji = {
  bulan: string;
  orang: HasilPegawai[];
  temuan: SumberGaji["temuan"] & { absenKosong: number };
  tidakTampil: string[];
};
export type TransferResmi = TahapBayarGaji & { karyawan_id: string; tahap: 1 | 2 };
export type OverlayGaji = {
  bayar: TransferResmi[];
  tf1Beku: Record<string, number>;
  slip: Record<string, { versi: number; terbit_pada: string; isi: HasilPegawai }>;
  seblak: { voucher: number; selesai: number } | null;
};
export type PegawaiTersaji = HasilPegawai & {
  nominal: { tf1: number; tf2: number; total: number } | null;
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

export function siapkanRekapGaji(bulan: string, sumber: SumberGaji): SnapshotGaji {
  const periode = periodeGaji(bulan);
  const perOrang = sumber.orang.map((k) => {
    const hari = k.hari.map((baris) => ({ baris, nilai: nilaiHariAbsen(baris) }));
    const sah = hari.filter(({ nilai }) => nilai.hadir).map(({ baris }) => baris.tanggal).sort();
    return { k, hari, absenSahTerakhir: sah.at(-1) ?? null };
  });
  const sahTerakhir = perOrang.flatMap((k) => k.absenSahTerakhir ? [k.absenSahTerakhir] : []).sort().at(-1) ?? null;
  const orang: HasilPegawai[] = [];
  const tidakTampil: string[] = [];
  for (const { k, hari, absenSahTerakhir } of perOrang) {
    const layak = kelayakanGaji({ ...k, absenSahTerakhir }, periode, sahTerakhir);
    if (layak.tidakTampil) tidakTampil.push(k.id);
    if (!layak.masukRekap) continue;
    const skema = skemaGajiPeriode(k, periode.akhir);
    const terlambat = hari.filter(({ nilai }) => nilai.telat > 0)
      .map(({ baris, nilai }) => ({ tanggal: baris.tanggal, menit: nilai.telat }));
    const data: HasilPegawai = { id: k.id, nama: k.nama, outlet_id: k.outlet_id, outlet: k.outlet,
      jabatan: k.jabatan, hasil: null, alasan: null, terlambat };
    if (!skema) data.alasan = "Skema gaji perlu diperiksa";
    else if (!sumber.tarif.umum || !sumber.denda || hari.some(({ baris }) => !baris.jam)) {
      data.alasan = "Tarif atau pengaturan jam belum tersedia";
    } else {
      const masukan: MasukanGajiBulanan = {
        bulan, tarif: sumber.tarif, parameter: parameterP53, dendaTelat: sumber.denda,
        karyawan: { id: k.id, outlet_id: k.outlet_id, jabatan: k.jabatan, tanggalKeluar: k.tanggal_keluar, skema },
        jamKerja: hari.flatMap(({ baris }) => baris.jam ? [{ ...baris.jam, berlaku_mulai: baris.tanggal }] : []),
        hari: hari.map(({ baris }) => {
          const setuju = new Set(baris.banding.filter((item) => item.status === "Disetujui").map((item) => item.rincian));
          return {
            tanggal: baris.tanggal, masuk: baris.masuk, pulang: baris.pulang,
            durasiMajooMenit: baris.durasi !== null && baris.durasi <= 960 ? baris.durasi : undefined,
            status: baris.perlu_dicek ? "menunggu" : baris.penolakan ? "ditolak" : "sah",
            bandingLupaAbsen: setuju.has("lupa_absen"), bandingTelat: setuju.has("telat"),
            izinSebagian: baris.izin_sebagian ?? undefined, lemburDisetujui: baris.lembur,
          };
        }),
        penyesuaian: { ...k.penyesuaian, tanggalAtribut: hari.flatMap(({ baris, nilai }) =>
          nilai.hadir ? baris.atribut.map(() => baris.tanggal) : []) },
      };
      data.hasil = hitungGajiUntukRekap(masukan);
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
      !!baris.bagian_kosong && baris.bagian_kosong !== "keduanya" && !nilai.hadir
      && !baris.banding.some(({ status }) => status !== "Ditolak"))).length } };
}

export function tampilkanRekap(snapshot: SnapshotGaji, overlay: OverlayGaji, ditutup: string | null, tanda: string | null): PeriodeGajiTersaji {
  const orang = snapshot.orang.map((o) => {
    const beku = overlay.tf1Beku[o.id];
    if (ditutup || !o.hasil || beku === undefined) return o;
    const komponen = o.hasil.komponen;
    const tf2 = komponen.tf2 + (o.koreksiTf2 ?? 0);
    return { ...o, hasil: { ...o.hasil, komponen: { ...komponen, tf1: beku, tf2, total: beku + tf2 } } };
  });
  return { ...snapshot, ...overlay, ditutup, tanda, orang: orang.map((o) => {
    const nominal = o.hasil?.komponen;
    return { ...o, nominal: nominal ? { tf1: nominal.tf1, tf2: nominal.tf2, total: nominal.total } : null,
      ringkasanHadir: nominal?.hadir ?? null, bolehRinci: true };
  }) };
}

export function batasiRincian(data: PeriodeGajiTersaji, peran: string): PeriodeGajiTersaji {
  if (peran !== "manager") return data;
  return { ...data, orang: data.orang.map((o) => ({ ...o, hasil: null, terlambat: [], koreksiTf2: undefined, bolehRinci: false })) };
}

