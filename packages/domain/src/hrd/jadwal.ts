import { HARI_JADWAL } from "#domain/hrd/kebutuhan-jadwal";

export const POLA_AWAL_CK = "1111110";

export type KaryawanJadwal = {
  id: string;
  nama: string;
  jabatan: string;
  outlet_asal: string;
  jenis_kelamin: string | null;
  tampil: boolean;
  freelance?: boolean;
};

export type AnggotaJadwal = KaryawanJadwal & { pola: string };
export type VersiJadwal = { id: number; berlaku_mulai: string };

export function versiJadwalPada<T extends VersiJadwal>(versi: readonly T[], tanggal: string) {
  return versi.reduce<T | undefined>((efektif, kandidat) => {
    if (kandidat.berlaku_mulai > tanggal) return efektif;
    if (!efektif || kandidat.berlaku_mulai > efektif.berlaku_mulai
      || (kandidat.berlaku_mulai === efektif.berlaku_mulai && kandidat.id > efektif.id)) return kandidat;
    return efektif;
  }, undefined);
}

export function indeksHariJadwal(tanggal: string) {
  return (new Date(tanggal + "T00:00:00Z").getUTCDay() + 6) % HARI_JADWAL.length;
}

export function pekanDrafJadwal(mulai: string, versiBerikutnya: string | null) {
  const panjangPekan = HARI_JADWAL.length;
  const hariMulai = indeksHariJadwal(mulai);
  const waktuMulai = Date.parse(mulai + "T00:00:00Z");
  return HARI_JADWAL.map((hari, indeks) => {
    const selisih = (indeks - hariMulai + panjangPekan) % panjangPekan;
    const tanggal = new Date(waktuMulai + selisih * 86_400_000).toISOString().slice(0, 10);
    const diLuarDraf = versiBerikutnya && tanggal >= versiBerikutnya ? "Versi berikutnya" : null;
    return { hari, tanggal, diLuarDraf };
  });
}

export function cakupanPekanDraf(mulai: string, berikut: string | null) {
  const geser = (tanggal: string, hari: number) =>
    new Date(Date.parse(tanggal + "T00:00:00Z") + hari * 86_400_000).toISOString().slice(0, 10);
  return { akhir: geser(mulai, 6), sampai: berikut ? geser(berikut, -1) : null };
}

export function jumlahHariMasuk(pola: string) {
  return [...pola].filter((hari) => hari === "1").length;
}

export function hitungJadwal(anggota: readonly AnggotaJadwal[], butuh: readonly (number | null)[]) {
  const aktif = [...new Map(anggota.filter((orang) => orang.id && orang.tampil && !orang.freelance)
    .map((orang) => [orang.id, orang])).values()];
  const terjadwal = HARI_JADWAL.map((_, hari) => aktif.filter((orang) => orang.pola[hari] === "1").length);
  const ideal = butuh.length === HARI_JADWAL.length && butuh.every((nilai) => nilai !== null)
    ? Math.ceil(butuh.reduce<number>((total, nilai) => total + (nilai ?? 0), 0) / 5) : null;
  return { aktif: aktif.length, terjadwal, ideal };
}

export function statusPerbandinganJadwal(terjadwal: number, kebutuhan: number | null) {
  if (kebutuhan === null) return null;
  return terjadwal < kebutuhan ? "Kurang" : terjadwal > kebutuhan ? "Lebih" : "Pas";
}

export type JadwalLintasOutlet = { id: string; outlet_id: string; tanggal: string };
const pimpinan = (orang: KaryawanJadwal) => orang.jabatan === "SPV" || orang.jabatan === "Wakil SPV";
const wanita = (orang: KaryawanJadwal) => orang.jenis_kelamin === "Perempuan";

export function labelOutletJadwal(id: string, daftar: readonly { id: string; nama: string }[]) {
  const nama = daftar.find((outlet) => outlet.id === id)?.nama;
  return nama ? id + "-" + nama : id;
}

export function periksaJadwal({
  anggota, outlet, berlaku, lintas, liburBerurutan, butuh, outletDaftar = [],
}: {
  anggota: readonly AnggotaJadwal[];
  outlet: string;
  outletDaftar?: readonly { id: string; nama: string }[];
  berlaku: string;
  lintas: readonly JadwalLintasOutlet[];
  liburBerurutan: boolean;
  butuh: readonly (number | null)[];
}) {
  const jumlahID = new Map<string, number>();
  for (const orang of anggota) jumlahID.set(orang.id, (jumlahID.get(orang.id) ?? 0) + 1);
  const perOrang = anggota.map((orang) => {
    const peringatan: string[] = [];
    const info: string[] = [];
    const hari = jumlahHariMasuk(orang.pola);
    if (!orang.id || !orang.nama) peringatan.push("ID tidak ditemukan di Data Karyawan");
    if ((jumlahID.get(orang.id) ?? 0) > 1) peringatan.push("ID ganda di jadwal Outlet");
    if (outlet !== "00" && pimpinan(orang) && orang.pola.slice(4) !== "111") {
      peringatan.push("SPV/Wakil SPV perlu masuk Jumat–Minggu");
    }
    if (hari > 6) peringatan.push("Lebih dari 6 hari/minggu");
    if (liburBerurutan && hari === 5 && !(orang.pola + orang.pola[0]).includes("00")) {
      peringatan.push("Dua hari libur tidak berurutan");
    }
    for (const jadwal of lintas) {
      if (jadwal.id === orang.id && jadwal.outlet_id !== outlet
        && jadwal.tanggal >= berlaku
        && orang.pola[indeksHariJadwal(jadwal.tanggal)] === "1") {
        peringatan.push("Masuk juga di Outlet " + jadwal.outlet_id + " pada " + jadwal.tanggal);
      }
    }
    if (!orang.tampil) info.push("Tidak tampil");
    if (!orang.jenis_kelamin) info.push("Jenis kelamin belum diisi");
    if (orang.outlet_asal !== outlet) info.push("Outlet asal " + labelOutletJadwal(orang.outlet_asal, outletDaftar));
    if (hari === 6) info.push("6 hari/minggu");
    return { peringatan, info };
  });
  const perOutlet: string[] = [];
  if (outlet === "00" || !anggota.length) return { perOrang, perOutlet };
  const aktif = anggota.filter((orang) => orang.id && orang.tampil && !orang.freelance);
  const pemimpin = aktif.filter(pimpinan);
  if (new Set(pemimpin.map((orang) => orang.id)).size < 2) perOutlet.push("SPV/Wakil SPV belum lengkap");
  const tanpaPemimpin = HARI_JADWAL.filter((_, hari) => !pemimpin.some((orang) => orang.pola[hari] === "1"));
  if (tanpaPemimpin.length) perOutlet.push("Tanpa SPV/Wakil SPV: " + tanpaPemimpin.join(", "));
  if (aktif.some(wanita) && !aktif.some((orang) => wanita(orang) && orang.pola[4] === "1")) {
    perOutlet.push("Jumat tanpa karyawan perempuan");
  }
  const { terjadwal } = hitungJadwal(anggota, butuh);
  const kurang = HARI_JADWAL.filter((_, hari) => butuh[hari] != null && terjadwal[hari] < butuh[hari]!);
  if (kurang.length) perOutlet.push("Kurang orang: " + kurang.join(", "));
  return { perOrang, perOutlet };
}
