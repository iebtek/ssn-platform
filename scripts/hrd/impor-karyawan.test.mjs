import { test } from "node:test";
import { deepEqual, equal, match, doesNotMatch } from "node:assert/strict";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { execFileSync, spawnSync } from "node:child_process";
import { siapkanImpor } from "./impor-karyawan.mjs";

const { utils, writeFile } = createRequire(new URL("../../apps/web/package.json", import.meta.url))("xlsx");

const judulMaster = [
  "id", "nama", "id-nama", "tampil di web (tampil / tidak tampil)", "nama di majoo (persis sama)",
  "outlet saat ini", "jabatan", "wajib absen majoo?", "tgl masuk", "tgl keluar", "jenis resign",
  "skema manual (opsional, menimpa otomatis)", "tarif/jam khusus (kosong = standar)",
  "tunj. jabatan (rp) (kosong = standar)", "tunj. loyalitas tetap per bulan (rp) (kosong = 0)",
  "setor tunai tetap per bulan (rp) (kosong = 0)", "tgl tercatat di web (otomatis saat pengajuan ...)",
  "batas onboarding (otomatis: tgl tercatat + 7 hari)", "spk ditandatangani (belum / sudah)",
  "seragam diserahkan (belum / sudah)", "meeting onboarding (belum / sudah)", "masuk grup wa (belum / sudah)",
  "status onboarding (otomatis)", "bank / e-wallet", "no. rekening / e-wallet", "nama pemilik rekening",
  "no. shopeepay (untuk seblak berkah)", "no. gopay (untuk seblak berkah)", "no. ovo (untuk seblak berkah)",
  "id head office (ho-01 ... ho-10) (kosong = bukan tim ho)", "jenis resign ho (baik-baik / mendadak / dikeluarkan)",
  "tgl keluar ho (hari terakhir kerja di ho)", "catatan", "menggantikan id (id orang yang digantikan; ...)",
  "nama lengkap", "nama panggilan", "no. hp", "email", "nik", "no. kk", "tempat lahir", "tanggal lahir",
  "alamat lengkap", "provinsi", "kota/kabupaten", "kode pos", "jenis kelamin", "ukuran seragam",
  "foto karyawan (link)", "foto ktp (link)",
];
const contohMaster = [
  "UJI-1", "Contoh Singkat", "ID-NAMA-ABAIKAN", "Tampil", "Contoh Majoo", "03-Kaliombo", "Staff", "Ya",
  "1 Jan 2024", "2 Jan 2025", "baik-baik", "Contoh Skema", "Rp 12.000", "111", "222", "Rp 3.000",
  "3 Jan 2024", "10 Jan 2024", "Sudah", "Belum", "Sudah", "Belum", "Contoh progres", "Bank contoh", "00012",
  "Contoh pemilik", "00021", "00022", "00023", "HO-UJI", "mendadak", "25 Des 2024", "Catatan contoh",
  "UJI-LAMA", "Contoh Lengkap", "Contoh panggilan", "0700000000", "", "0000000000000001", "ABAIAKAN-KK",
  "Kota Uji", "1 Jan 2000", "Alamat uji", "Jawa Timur", "Kabupaten Nganjuk", "00000", "Perempuan", "M",
  "Label foto", "https://example.invalid/ktp-tiruan",
];

function masterTiruan(t, judul, ...baris) {
  const dir = mkdtempSync(join(tmpdir(), "p15f-impor-uji-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const masukan = join(dir, "contoh.xlsx");
  const keluaran = join(dir, "contoh.impor-karyawan.sql");
  const buku = utils.book_new();
  const lembar = utils.aoa_to_sheet([[], [], [], judul, ...baris]);
  lembar.AW5.l = { Target: "https://example.invalid/foto-tiruan" };
  if (lembar.AX6) lembar.AX6.f = 'HYPERLINK("https://example.invalid/ktp-arsip","Label foto")';
  utils.book_append_sheet(buku, lembar, "Master_Karyawan");
  writeFile(buku, masukan);
  return { masukan, keluaran };
}

test("XLSX tiruan A–AX: judul resmi, tanggal masuk dan kedua tautan foto", (t) => {
  const judul = judulMaster.map((isi) => isi.replace(" (", "\n("));
  const kedua = [...contohMaster];
  kedua[0] = "UJI-2";
  kedua[5] = "09-Head Office";
  kedua[8] = "";
  kedua[34] = "";
  const { masukan, keluaran } = masterTiruan(t, judul, contohMaster, kedua);
  const stdout = execFileSync(process.execPath, ["scripts/hrd/impor-karyawan.mjs", masukan, keluaran], { encoding: "utf8" });
  const { sql, ringkasan } = siapkanImpor(masukan);
  deepEqual(JSON.parse(stdout), ringkasan);
  deepEqual(ringkasan.perOutlet, { "03": 1, HO: 1 });
  equal(ringkasan.fatal, 0);
  match(sql, /select hrd\.impor_master_dengan_tautan\(/);
  const muatan = /decode\('([A-Za-z0-9+/=]+)'/.exec(sql)[1];
  const [pertama, arsip] = JSON.parse(Buffer.from(muatan, "base64").toString("utf8"));
  const hasil = {
    id: "UJI-1", nama: "Contoh Singkat", nama_majoo: "Contoh Majoo", nama_lengkap: "Contoh Lengkap",
    tampil_di_web: true, wajib_absen: true, outlet_id: "03", jabatan: "Staff",
    tanggal_tercatat: "2024-01-01", tanggal_keluar: "2025-01-02", tanggal_keluar_ho: "2024-12-25",
    jenis_resign: "baik-baik", jenis_resign_ho: "mendadak", id_head_office: "HO-UJI",
    batas_onboarding: "2024-01-10", status_spk: "Sudah", status_seragam: "Belum", status_meeting: "Sudah",
    status_grup: "Belum", bank: "Bank contoh", nomor_rekening: "00012", shopeepay: "00021", gopay: "00022",
    ovo: "00023", alamat: "Alamat uji", kota: "Kabupaten Nganjuk", tarif_jam_khusus: "12000", setor_tunai_tetap: "3000",
    tautan_foto: "https://example.invalid/foto-tiruan", tautan_foto_ktp: "https://example.invalid/ktp-tiruan",
  };
  deepEqual(Object.fromEntries(Object.keys(hasil).map((kunci) => [kunci, pertama[kunci]])), hasil);
  equal(arsip.tanggal_tercatat, "2024-01-03");
  equal(arsip.outlet_id, "HO");
  equal(arsip.nama_lengkap, "Contoh Singkat");
  equal(arsip.tautan_foto_ktp, "https://example.invalid/ktp-arsip");
  doesNotMatch(JSON.stringify(pertama), /ABAIAKAN|tunjangan/);
  doesNotMatch(stdout, /Contoh|example\.invalid|UJI-1/);
});

test("CLI menyebut judul wajib yang hilang tanpa mencetak header asing atau isi workbook", (t) => {
  const judul = [...judulMaster];
  judul[0] = "HEADER-ASING";
  judul[1] = "NAMA SINGKAT";
  judul[37] = "";
  const { masukan, keluaran } = masterTiruan(t, judul, contohMaster);
  const hasil = spawnSync(process.execPath, ["scripts/hrd/impor-karyawan.mjs", masukan, keluaran], { encoding: "utf8" });
  equal(hasil.status, 1);
  equal(hasil.stderr.trim(), "Judul wajib Master_Karyawan hilang di baris ke-4: ID, Nama, Email.");
  equal(hasil.stdout, "");
  equal(existsSync(keluaran), false);
});

test("XLSX tiruan: cocokkan provinsi dan kota unik, pertahankan kota ambigu", (t) => {
  const cocok = [
    ["Nganjuk", "Kabupaten Nganjuk"], ["NGANJUK", "Kabupaten Nganjuk"], ["nganjuk", "Kabupaten Nganjuk"],
    ["Kabupaten Kediri", "Kabupaten Kediri"], ["KABUPATEN KEDIRI", "Kabupaten Kediri"],
    ["Kab. Kediri", "Kabupaten Kediri"], ["KAB. KEDIRI", "Kabupaten Kediri"], ["Kab.Kediri", "Kabupaten Kediri"],
    ["Kab Kediri", "Kabupaten Kediri"], ["Kota Kediri", "Kota Kediri"], ["KOTA KEDIRI", "Kota Kediri"],
    ["kota kediri", "Kota Kediri"], ["Kabupaten Madiun", "Kabupaten Madiun"], ["Kab.Madiun", "Kabupaten Madiun"],
    ["Kab madiun", "Kabupaten Madiun"], ["kab madiun", "Kabupaten Madiun"], ["NGAWI", "Kabupaten Ngawi"],
    ["Kab.Kedri", "Kabupaten Kediri"], ["Kota Kedri", "Kota Kediri"],
  ];
  const ambigu = ["Kediri", "kediri", "KEDIRI", "Kedri", "Madiun", "madiun", "Malang"];
  const apaAdanya = ["Kota", "Kabupaten", "nhakuk", "kota madiun kab.caruban mejayan", ""];
  const kasus = [...cocok, ...[...ambigu, ...apaAdanya].map((kota) => [kota, kota === "Kedri" ? "Kediri" : kota])];
  const variasiProvinsi = ["Jawa Timur", "Jawa timur", "JAWA TIMUR", "jawa timur", "Jawatimur"];
  const barisUji = kasus.map(([kota], i) => {
    const baris = [...contohMaster];
    baris[0] = "UJI-WILAYAH-" + i;
    baris[43] = i === 0 || i === kasus.length - 1 ? "" : variasiProvinsi[i % variasiProvinsi.length];
    baris[44] = kota;
    return baris;
  });
  const { masukan, keluaran } = masterTiruan(t, judulMaster, ...barisUji);
  const stdout = execFileSync(process.execPath, ["scripts/hrd/impor-karyawan.mjs", masukan, keluaran], { encoding: "utf8" });
  const ringkasan = JSON.parse(stdout);
  const { sql } = siapkanImpor(masukan);
  const muatan = /decode\('([A-Za-z0-9+/=]+)'/.exec(sql)[1];
  const data = JSON.parse(Buffer.from(muatan, "base64").toString("utf8"));
  deepEqual(data.map(({ kota, provinsi }) => [kota, provinsi]), kasus.map(([, kota], i) =>
    [kota, i === kasus.length - 1 ? "" : "Jawa Timur"]));
  equal(ringkasan.kota_dicocokkan, cocok.length);
  equal(ringkasan.kota_ambigu, ambigu.length);
  equal(ringkasan.kota_apa_adanya, apaAdanya.length);
  equal(ringkasan.provinsi_dicocokkan, kasus.length - 1);
  equal(ringkasan.tidakLolos.kota, ambigu.length + apaAdanya.length);
  equal(ringkasan.fatal, 0);
  doesNotMatch(stdout, /Nganjuk|Jawa Timur|nhakuk|UJI-WILAYAH/);
});

test("XLSX tiruan: pertahankan nol awal, abaikan KK dan cetak jumlah saja", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "p15e-impor-uji-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const masukan = join(dir, "contoh.xlsx");
  const keluaran = join(dir, "contoh.impor-karyawan.sql");
  const buku = utils.book_new();
  const kepala = ["ID", "Nama", "Tampil di Web", "Outlet saat ini", "Jabatan", "Email", "NIK", "No. HP",
    "No. rekening", "No. KK", "Alamat", "Ukuran seragam"];
  const baris = ["UJI-1", "Contoh, 'Teratai'", "Ya", "CK", "Staff", "", "0000000000000001", "0700000000",
    "00012", "ABAIAKAN-KK", "Alamat uji", "ARSIP"];
  const lembar = utils.aoa_to_sheet([[], [], [], kepala, baris, ["UJI-2", ...baris.slice(1)]]);
  utils.book_append_sheet(buku, lembar, "Master_Karyawan");
  writeFile(buku, masukan);

  const stdout = execFileSync(process.execPath, ["scripts/hrd/impor-karyawan.mjs", masukan, keluaran], { encoding: "utf8" });
  const { sql, ringkasan } = siapkanImpor(masukan);
  deepEqual(JSON.parse(stdout), ringkasan);
  deepEqual(ringkasan.perOutlet, { "00": 2 });
  equal(ringkasan.nikGanda, 2);
  equal(ringkasan.tidakLolos.telepon, 2);
  equal(ringkasan.tidakLolos.ukuran_seragam, 2);
  doesNotMatch(stdout, /Teratai|ABAIAKAN|UJI-1|0000000000000001|0700000000|00012/);
  match(sql, /^begin;\n[\s\S]*,false\);\ncommit;\n$/);
  match(siapkanImpor(masukan, true).sql, /,true\);/);
  const muatan = /decode\('([A-Za-z0-9+/=]+)'/.exec(sql)[1];
  const [pertama] = JSON.parse(Buffer.from(muatan, "base64").toString("utf8"));
  equal(pertama.nik, "0000000000000001");
  equal(pertama.telepon, "0700000000");
  equal(pertama.nomor_rekening, "00012");
  equal(pertama.nama_lengkap, "Contoh, 'Teratai'");
  equal(Object.hasOwn(pertama, "kk"), false);
});
