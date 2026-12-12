import { hitungGajiUntukRekap, type KomponenGajiBulanan, type MasukanGajiBulanan } from "#domain/hrd/kontrak-gaji";
import { KasusGajiTertunda } from "#domain/hrd/rumus-gaji";

export const kolomKomponenGaji: Record<keyof KomponenGajiBulanan, string> = {
  hadir: "J", jamReguler: "K", hariLembur: "L", menitLemburCK: "SUM(Absensi_Bersih!AN)",
  gajiBruto: "M", kejadianTelat: "N", dendaTelat: "O", kejadianAtribut: "P", dendaAtribut: "Q",
  totalDenda: "R", gajiPokokBersih: "S", fraksiTf1: "T", tf1: "U", berhakTunjangan: "V",
  transport: "W", makan: "X", tunjanganJabatan: "Y", tunjanganLembur: "Z", setorTunai: "AA",
  rewardCheckpoint: "AB", loyalitas: "AC", bonus: "AD", sisaGajiPokok: "AE",
  selisihStok: "AF", potonganLain: "AG", tf2: "AH", total: "AI",
};

type Komponen = keyof KomponenGajiBulanan;
type BarisAcuan = { id: string; komponen: KomponenGajiBulanan };
type PeriodeUji = { bulan: string; masukan: readonly MasukanGajiBulanan[]; acuan: readonly BarisAcuan[] };
type NilaiBerbeda = { komponen: Komponen; kolom: string; sheet: number; hitung: number; selisih: number };
type Selisih =
  | ({ jenis: "komponen"; id: string } & NilaiBerbeda)
  | ({ jenis: "agregat" } & NilaiBerbeda)
  | { jenis: "baris_hilang" | "baris_lebih"; id: string }
  | { jenis: "keputusan_tertunda"; id: string; kasus: KasusGajiTertunda["kasus"] };

const semuaKomponen = Object.keys(kolomKomponenGaji) as Komponen[];

function indeks<T>(baris: readonly T[], ambilId: (baris: T) => string) {
  const hasil = new Map<string, T>();
  for (const item of baris) {
    const id = ambilId(item);
    if (typeof id !== "string" || !id.trim() || hasil.has(id)) throw new Error("ID kosong atau ganda di periode uji.");
    hasil.set(id, item);
  }
  return hasil;
}

function bandingNilai(komponen: Komponen, sheet: number, hitung: number): NilaiBerbeda | null {
  if (!Number.isFinite(sheet) || !Number.isFinite(hitung)) throw new Error("Komponen periode uji harus terisi angka.");
  // Sheet dan JS dapat merepresentasikan pecahan jam yang sama dengan perbedaan floating-point.
  const selisih = hitung - sheet;
  const sama = komponen === "jamReguler" ? Math.abs(selisih) < 1e-9 : selisih === 0;
  return sama ? null : { komponen, kolom: kolomKomponenGaji[komponen], sheet, hitung, selisih };
}

function agregat(baris: ReadonlyMap<string, KomponenGajiBulanan>, komponen: Komponen) {
  let jumlah = 0;
  for (const hasil of baris.values()) jumlah += hasil[komponen];
  return jumlah;
}

function ujiPeriode({ bulan, masukan, acuan }: PeriodeUji) {
  if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(bulan) || masukan.some(baris => baris.bulan !== bulan) || !acuan.length) {
    throw new Error("Periode atau data acuan uji tidak lengkap.");
  }
  const daftarMasukan = indeks(masukan, baris => baris.karyawan.id);
  const daftarAcuan = indeks(acuan, baris => baris.id);
  const komponenAcuan = new Map([...daftarAcuan].map(([id, baris]) => [id, baris.komponen]));
  const hasilHitung = new Map<string, KomponenGajiBulanan>();
  const selisih: Selisih[] = [];
  let tertunda = 0;

  for (const [id, baris] of daftarMasukan) {
    try {
      hasilHitung.set(id, hitungGajiUntukRekap(baris).komponen);
    } catch (error) {
      if (!(error instanceof KasusGajiTertunda)) throw error;
      tertunda++;
      selisih.push({ jenis: "keputusan_tertunda", id, kasus: error.kasus });
    }

    if (!daftarAcuan.has(id)) selisih.push({ jenis: "baris_lebih", id });
  }

  for (const [id, sheet] of komponenAcuan) {
    if (semuaKomponen.some(komponen => !Number.isFinite(sheet[komponen]))) {
      throw new Error("Komponen acuan uji harus terisi angka.");
    }
    if (!daftarMasukan.has(id)) selisih.push({ jenis: "baris_hilang", id });
    const hitung = hasilHitung.get(id);
    if (!hitung) continue;
    for (const komponen of semuaKomponen) {
      const beda = bandingNilai(komponen, sheet[komponen], hitung[komponen]);
      if (beda) selisih.push({ jenis: "komponen", id, ...beda });
    }
  }

  if (tertunda === 0) {
    for (const komponen of semuaKomponen) {
      if (komponen === "fraksiTf1") continue;
      const beda = bandingNilai(komponen, agregat(komponenAcuan, komponen), agregat(hasilHitung, komponen));
      if (beda) selisih.push({ jenis: "agregat", ...beda });
    }
  }

  return { bulan, barisSheet: acuan.length, barisHitung: hasilHitung.size, tertunda, selisih };
}

/** Pembandingan di luar aplikasi. Setiap pemanggilan menghitung ulang dari awal. */
export function ujiMundurGaji(periode: readonly PeriodeUji[]) {
  if (periode.length < 1 || periode.length > 2) throw new Error("Masukkan satu atau dua periode uji.");
  const daftarPeriode = indeks(periode, item => item.bulan);
  const laporan = [...daftarPeriode.values()].map(ujiPeriode);
  return { lulus: laporan.every(bulan => bulan.selisih.length === 0), periode: laporan };
}
