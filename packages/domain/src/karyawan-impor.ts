import { wilayah } from "#domain/karyawan-wilayah";

const judulKolom = {
  id: ["id"], nama_lengkap: ["nama lengkap"], nama_panggilan: ["nama panggilan"], nama: ["nama"],
  tampil_di_web: ["tampil di web"], nama_majoo: ["nama di majoo"], outlet_id: ["outlet saat ini"],
  jabatan: ["jabatan"], wajib_absen: ["wajib absen", "wajib absen majoo"], tanggal_keluar: ["tgl keluar"],
  jenis_resign: ["jenis resign"], skema_manual: ["skema manual"], tarif_jam_khusus: ["tarif/jam khusus"],
  setor_tunai_tetap: ["setor tunai tetap", "setor tunai tetap per bulan"], tanggal_tercatat: ["tgl tercatat di web"],
  batas_onboarding: ["batas onboarding"], status_spk: ["spk", "spk ditandatangani"],
  status_seragam: ["seragam", "seragam diserahkan"],
  status_meeting: ["meeting onboarding"], status_grup: ["masuk grup wa"], status_onboarding: ["status onboarding"],
  bank: ["bank/e-wallet"], nomor_rekening: ["no. rekening", "no. rekening/e-wallet"], nama_pemilik_rekening: ["nama pemilik rekening"],
  shopeepay: ["shopeepay", "no. shopeepay"], gopay: ["gopay", "no. gopay"], ovo: ["ovo", "no. ovo"],
  id_head_office: ["id head office"],
  jenis_resign_ho: ["jenis resign ho"], tanggal_keluar_ho: ["tgl keluar ho"], catatan: ["catatan"],
  menggantikan_id: ["menggantikan id"], telepon: ["no. hp"], email: ["email"],
  nik: ["nik"], tempat_lahir: ["tempat lahir"], tanggal_lahir: ["tgl lahir", "tanggal lahir"],
  alamat: ["alamat", "alamat lengkap"], provinsi: ["provinsi"], kota: ["kota/kab", "kota/kabupaten"], kode_pos: ["kode pos"],
  jenis_kelamin: ["jenis kelamin"], ukuran_seragam: ["ukuran seragam"],
  tautan_foto: ["foto karyawan"], tautan_foto_ktp: ["foto ktp"],
} as const;

type Kolom = keyof typeof judulKolom;
export type BarisImporKaryawan = Partial<Record<Kolom, string | boolean | null>>;
type Temuan = { baris: number; pesan: string; fatal?: boolean };
const kolomTanggal = ["tanggal_keluar", "tanggal_tercatat", "tanggal_keluar_ho", "tanggal_lahir", "batas_onboarding"] as const;
const kolomWajib = {
  id: "ID", nama: "Nama", tampil_di_web: "Tampil di Web", outlet_id: "Outlet saat ini", jabatan: "Jabatan", email: "Email",
} as const;

// Pesan hanya memakai judul baku, tanpa mengutip sel Excel.
export class GalatJudulMasterKaryawan extends Error {
  constructor(judulHilang: readonly string[]) {
    super("Judul wajib Master_Karyawan hilang di baris ke-4: " + judulHilang.join(", ") + ".");
  }
}

function normalisasiJudul(teks: string) {
  return teks.toLowerCase().split(/[?(]/, 1)[0]!.trim().replace(/\s+/g, " ").replace(/\s*\/\s*/g, "/");
}

export function gmailKaryawan(email: string) {
  return /^[a-z0-9][a-z0-9.+_-]*@gmail[.]com$/i.test(email);
}

function bacaCSV(teks: string) {
  const baris: string[][] = [];
  let kutip = false;
  let sel = "";
  let isi: string[] = [];
  const selesaiSel = () => { isi.push(sel.trim()); sel = ""; };
  const selesaiBaris = () => { selesaiSel(); baris.push(isi); isi = []; };
  const sumber = teks.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < sumber.length; i++) {
    const huruf = sumber[i];
    if (huruf === '"') {
      if (kutip && sumber[i + 1] === '"') { sel += huruf; i++; }
      else kutip = !kutip;
    } else if (!kutip && huruf === ",") selesaiSel();
    else if (!kutip && huruf === "\n") selesaiBaris();
    else sel += huruf;
  }
  if (kutip) throw new Error("Tanda kutip CSV belum ditutup.");
  if (sel || isi.length) selesaiBaris();
  return baris;
}

export function tanggalKaryawan(nilai: string) {
  if (!nilai) return null;
  const iso = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(nilai);
  const lokal = /^(\d\d?)[/-](\d\d?)[/-](\d{2}|\d{4})$/.exec(nilai);
  const teks = /^(\d\d?)\s+([a-z]+)\s+(\d{4})$/i.exec(nilai);
  const bulan = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"];
  let komponen: number[] | undefined;
  if (iso) komponen = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (lokal) komponen = [Number(lokal[3]) + (lokal[3]!.length === 2 ? 2000 : 0), Number(lokal[2]), Number(lokal[1])];
  else if (teks) komponen = [Number(teks[3]), bulan.indexOf(teks[2]!.slice(0, 3).toLowerCase()) + 1, Number(teks[1])];
  else if (/^\d{5}$/.test(nilai)) {
    return new Date(Date.UTC(1899, 11, 30) + Number(nilai) * 86_400_000).toISOString().slice(0, 10);
  }
  if (!komponen) return null;
  const [th, bl, tg] = komponen as [number, number, number];
  const waktu = new Date(Date.UTC(th, bl - 1, tg));
  if (waktu.getUTCFullYear() !== th || waktu.getUTCMonth() !== bl - 1 || waktu.getUTCDate() !== tg) return null;
  return waktu.toISOString().slice(0, 10);
}

const lokasi: Record<string, string> = {
  "central kitchen": "00", ck: "00", loceret: "01", warujayeng: "02",
  kaliombo: "03", pare: "04", caruban: "05", "head office": "HO", ho: "HO",
};
function outletKaryawan(teks: string) {
  const kode = /^(0[0-5]|09|HO)(?:$|\s*-)/i.exec(teks)?.[1];
  if (kode === "09") return "HO";
  return kode?.toUpperCase() ?? lokasi[teks.toLowerCase()] ?? "";
}

const kunciProvinsi = (nama: string) => nama.toLowerCase().replace(/\s/g, "");
const kunciKota = (nama: string) => nama.toLowerCase().replace(/[.\s]/g, "");
const provinsiResmi = new Map(Object.keys(wilayah).map((nama) => [kunciProvinsi(nama), nama]));
const kotaResmi = Object.entries(wilayah).flatMap(([provinsi, kota]) => kota.map((nama) => {
  const namaPolos = nama.replace(/^(?:Kabupaten|Kota) /, "");
  const polos = kunciKota(namaPolos);
  const alias = nama.startsWith("Kabupaten ") ? [polos, kunciKota(nama), "kab" + polos] : [polos, kunciKota(nama)];
  return { provinsi, nama, namaPolos, polos, alias };
}));

function bedaSatuHuruf(a: string, b: string) {
  const [pendek, panjang] = a.length <= b.length ? [a, b] : [b, a];
  if (panjang.length - pendek.length > 1) return false;
  let i = 0;
  while (i < pendek.length && pendek[i] === panjang[i]) i++;
  if (i === pendek.length) return pendek.length !== panjang.length;
  return pendek.slice(i + Number(pendek.length === panjang.length)) === panjang.slice(i + 1);
}

function cocokkanKota(teks: string, provinsi?: string) {
  const kunci = kunciKota(teks);
  if (!kunci || /^(?:kab|kabupaten|kota)$/.test(kunci)) return { calon: [] };
  const calon = kotaResmi.filter((kota) => !provinsi || kota.provinsi === provinsi);
  const persis = calon.filter((kota) => kota.alias.includes(kunci));
  if (persis.length || !/^\p{L}+$/u.test(kunci)) return { calon: persis };

  const hampir = calon.filter((kota) => kota.alias.some((alias) => bedaSatuHuruf(kunci, alias)));
  const ejaan = new Set(hampir.map((kota) => kota.namaPolos));
  // Satu ejaan bisa merujuk ke Kabupaten dan Kota. Benahi ejaannya saja.
  const ejaanPolos = ejaan.size === 1 && hampir.every((kota) => bedaSatuHuruf(kunci, kota.polos))
    ? hampir[0]?.namaPolos : undefined;
  return { calon: hampir, ejaanPolos };
}

export function parseImporKaryawan(teks: string, tautanSel?: (baris: number, kolom: number) => string | undefined) {
  const csv = bacaCSV(teks);
  const kepala = csv[3]?.map(normalisasiJudul) ?? [];
  const indeks = Object.fromEntries(Object.entries(judulKolom).map(([kunci, judul]) =>
    [kunci, kepala.findIndex((nama) => judul.some((alias) => alias === nama))])) as Record<Kolom, number>;
  const judulHilang = (Object.keys(kolomWajib) as (keyof typeof kolomWajib)[])
    .filter((kunci) => indeks[kunci] < 0).map((kunci) => kolomWajib[kunci]);
  if (judulHilang.length) throw new GalatJudulMasterKaryawan(judulHilang);
  const kolomTanggalMasuk = kepala.indexOf("tgl masuk");
  const temuan: Temuan[] = [];
  const idTerlihat = new Set<string>();
  const emailTerlihat = new Map<string, number>();
  const ringkasanWilayah = { kota_dicocokkan: 0, kota_ambigu: 0, kota_apa_adanya: 0, provinsi_dicocokkan: 0 };
  const daftar = csv.slice(4).flatMap((sel, i) => {
    if (!sel.some(Boolean)) return [];
    const baris = i + 5;
    const nilai = Object.fromEntries(Object.entries(indeks).map(([k, j]) => [k, sel[j] ?? ""])) as Record<Kolom, string>;
    const info = (pesan: string, fatal = false) => temuan.push({ baris, pesan, fatal });
    if (!nilai.id || idTerlihat.has(nilai.id.toLowerCase())) info("ID kosong atau ganda.", true);
    idTerlihat.add(nilai.id.toLowerCase());
    const tampil = /^(ya|tampil(?: di web)?|true|1|✓)$/i.test(nilai.tampil_di_web);
    const email = nilai.email.toLowerCase();
    if (email) emailTerlihat.set(email, (emailTerlihat.get(email) ?? 0) + 1);
    const outlet_id = outletKaryawan(nilai.outlet_id);
    if (!outlet_id) info("Outlet belum dikenali.", true);
    const jabatan = ["Staff", "SPV", "Wakil SPV", "Kasir"].find((j) => j.toLowerCase() === nilai.jabatan.toLowerCase());
    if (!jabatan) info("Jabatan belum dikenali.", true);
    const nama_lengkap = nilai.nama_lengkap || nilai.nama;
    if (!nama_lengkap) info("Nama karyawan kosong.", true);
    const data: BarisImporKaryawan = { ...nilai, nama_lengkap, outlet_id, jabatan, email, tampil_di_web: tampil,
      wajib_absen: /^(ya|wajib(?: absen)?|true|1|✓)$/i.test(nilai.wajib_absen) };
    const provinsi = provinsiResmi.get(kunciProvinsi(nilai.provinsi));
    const { calon: calonKota, ejaanPolos } = cocokkanKota(nilai.kota, provinsi);
    const [kota] = calonKota.length === 1 ? calonKota : [];
    if (kota) {
      data.kota = kota.nama;
      ringkasanWilayah.kota_dicocokkan++;
    } else if (calonKota.length > 1) {
      data.kota = ejaanPolos ?? nilai.kota;
      ringkasanWilayah.kota_ambigu++;
    } else ringkasanWilayah.kota_apa_adanya++;

    const provinsiCocok = provinsi ?? (nilai.provinsi ? undefined : kota?.provinsi);
    if (provinsiCocok) {
      data.provinsi = provinsiCocok;
      ringkasanWilayah.provinsi_dicocokkan++;
    }
    for (const k of kolomTanggal) {
      const masuk = k === "tanggal_tercatat" ? sel[kolomTanggalMasuk] : undefined;
      const sumber = masuk || nilai[k];
      data[k] = tanggalKaryawan(sumber);
      if (sumber && !data[k]) info("Format tanggal belum dikenal pada " + (masuk ? "tgl masuk" : judulKolom[k][0]) + ".", true);
    }
    for (const k of ["tautan_foto", "tautan_foto_ktp"] as const) {
      const tautan = indeks[k] < 0 ? "" : (tautanSel?.(baris, indeks[k]) ?? nilai[k]).trim();
      data[k] = /^https?:\/\/\S+$/i.test(tautan) ? tautan : null;
    }
    for (const k of ["tarif_jam_khusus", "setor_tunai_tetap"] as const) {
      const angka = nilai[k].replace(/^Rp\s*/i, "").replaceAll(".", "").replace(",", ".");
      data[k] = angka || null;
      if (angka && !/^\d+(\.\d+)?$/.test(angka)) info("Format angka belum dikenal pada " + judulKolom[k][0] + ".", true);
    }
    const jenis = nilai.jenis_resign.toLowerCase().replace(/^resign\s+/, "").replace("baik baik", "baik-baik");
    data.jenis_resign = jenis || null;
    if (jenis && !["baik-baik", "mendadak", "dikeluarkan"].includes(jenis)) info("Jenis resign belum dikenal.", true);
    return [{ data, baris, email, tampil }];
  });
  let undangan = 0;
  for (const { tampil, email, baris } of daftar) {
    if (!tampil) continue;
    const masalah = !email ? "Email kosong." : !gmailKaryawan(email) ? "Email bukan Gmail atau formatnya salah."
      : (emailTerlihat.get(email) ?? 0) > 1 ? "Email ganda." : "";
    if (masalah) temuan.push({ baris, pesan: masalah + " Perlu dicek HRD." });
    else undangan++;
  }
  if (!daftar.length) throw new Error("CSV belum berisi data karyawan.");
  return { data: daftar.map(({ data }) => data), temuan, undangan, ringkasanWilayah };
}
