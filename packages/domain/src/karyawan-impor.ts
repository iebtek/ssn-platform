const judulKolom = {
  id: ["id"], nama_lengkap: ["nama lengkap"], nama_panggilan: ["nama panggilan"], nama: ["nama"],
  tampil_di_web: ["tampil di web"], nama_majoo: ["nama di majoo"], outlet_id: ["outlet saat ini"],
  jabatan: ["jabatan"], wajib_absen: ["wajib absen"], tanggal_keluar: ["tgl keluar"],
  jenis_resign: ["jenis resign"], skema_manual: ["skema manual"], tarif_jam_khusus: ["tarif/jam khusus"],
  setor_tunai_tetap: ["setor tunai tetap"], tanggal_tercatat: ["tgl tercatat di web"],
  batas_onboarding: ["batas onboarding"], status_spk: ["spk"], status_seragam: ["seragam"],
  status_meeting: ["meeting onboarding"], status_grup: ["masuk grup wa"], status_onboarding: ["status onboarding"],
  bank: ["bank/e-wallet"], nomor_rekening: ["no. rekening"], nama_pemilik_rekening: ["nama pemilik rekening"],
  shopeepay: ["shopeepay"], gopay: ["gopay"], ovo: ["ovo"], id_head_office: ["id head office"],
  jenis_resign_ho: ["jenis resign ho"], tanggal_keluar_ho: ["tgl keluar ho"], catatan: ["catatan"],
  menggantikan_id: ["menggantikan id"], telepon: ["no. hp"], email: ["email"],
  nik: ["nik"], kk: ["no. kk"], tempat_lahir: ["tempat lahir"], tanggal_lahir: ["tgl lahir", "tanggal lahir"],
  alamat: ["alamat"], provinsi: ["provinsi"], kota: ["kota/kab"], kode_pos: ["kode pos"],
  jenis_kelamin: ["jenis kelamin"], ukuran_seragam: ["ukuran seragam"],
} as const;

type Kolom = keyof typeof judulKolom;
export type BarisImporKaryawan = Partial<Record<Kolom, string | boolean | null>>;
type Temuan = { baris: number; pesan: string; fatal?: boolean };
const kolomTanggal = ["tanggal_keluar", "tanggal_tercatat", "tanggal_keluar_ho", "tanggal_lahir", "batas_onboarding"] as const;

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
  const kode = /^(0[0-5]|HO)(?:$|\s*-)/i.exec(teks)?.[1];
  return kode?.toUpperCase() ?? lokasi[teks.toLowerCase()] ?? "";
}

export function parseImporKaryawan(teks: string) {
  const csv = bacaCSV(teks);
  const kepala = csv[3]?.map((s) => s.toLowerCase().replace(/\s+/g, " ")) ?? [];
  const indeks = Object.entries(judulKolom).map(([key, nilai]) =>
    [key as Kolom, kepala.findIndex((nama) => nilai.some((judul) => judul === nama))] as const);
  const kolomWajib = ["id", "nama", "outlet_id", "jabatan", "email", "tampil_di_web"];
  if (indeks.some(([k, i]) => i < 0 && kolomWajib.includes(k))) throw new Error("Judul Master_Karyawan harus ada di baris ke-4.");
  const temuan: Temuan[] = [];
  const idTerlihat = new Set<string>();
  const emailTerlihat = new Map<string, number>();
  const daftar = csv.slice(4).flatMap((sel, i) => {
    if (!sel.some(Boolean)) return [];
    const baris = i + 5;
    const nilai = Object.fromEntries(indeks.map(([k, j]) => [k, sel[j] ?? ""])) as Record<Kolom, string>;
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
    for (const k of kolomTanggal) {
      data[k] = tanggalKaryawan(nilai[k]);
      if (nilai[k] && !data[k]) info("Format tanggal belum dikenal pada " + judulKolom[k][0] + ".", true);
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
  return { data: daftar.map(({ data }) => data), temuan, undangan };
}
