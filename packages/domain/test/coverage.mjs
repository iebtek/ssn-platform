import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { normalisasiAlamat } from "../src/peran.ts";
import { ujiAcuan } from "../src/produksi/acuan-fixtures.mjs";
import { registerLogFixtures } from "../src/produksi/log-cases.mjs";
import { kasusP9a3 } from "../src/penjualan-kasus.mjs";
import { registerFixtures } from "./fixture-cases.mjs";
import "../fixtures/impor/cek.mjs";
import "../src/impor/resep.test.mjs";
import "./hrd-cases.mjs";
import "./logistik-cases.mjs";
import { registerJadwalCases } from "./jadwal-cases.mjs";
import "./nota-cases.mjs";
import "./p47-cases.mjs";
import "./p48-cases.mjs";
import "./p53-outlet-cases.mjs";
import "./p53-ck-cases.mjs";
import "./p53-kontrak-cases.mjs";
import "./p53-uji-mundur-cases.mjs";
import "./p54-cases.mjs";
import "../../../supabase/functions/dokumen-sinkron/google.test.ts";


// Ikut hitung sumber yang belum diimpor oleh satu pun tes.
for (const sumber of globSync("src/**/*.ts", { exclude: ["**/*.test.ts", "**/*.d.ts"] }))
  await import(pathToFileURL(sumber).href);

registerFixtures(test, test.skip);
registerJadwalCases(test);
ujiAcuan(test);
registerLogFixtures(test);
kasusP9a3(test, assert.deepEqual);

test("normalisasi alamat undangan mempertahankan alias dan domain", () => {
  const domain = "kantor.example.test";
  assert.equal(normalisasiAlamat(["  Divisi+CK", domain.toUpperCase() + "  "].join("@")),
    ["divisi+ck", domain].join("@"));
});

test("Pendaftaran HRD memeriksa format dan membaca Master_Karyawan", async () => {
  const { validasiDataKaryawan, normalisasiHp, hariWib } = await import("../src/karyawan-validasi.ts");
  const { cekPengajuanKaryawan } = await import("../src/karyawan-pengajuan.ts");
  const { parseImporKaryawan } = await import("../src/karyawan-impor.ts");
  const contoh = {
    nama_lengkap: "Contoh Karyawan", nama_panggilan: "Contoh", outlet_id: "03", jabatan: "Staff",
    telepon: "+628000000000", tanggal_tercatat: "2025-01-01", nik: "0000000000000001",
    tanggal_lahir: "2000-01-01", provinsi: "Jawa Timur", kota: "Kabupaten Nganjuk",
  };
  assert.match(hariWib(), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(normalisasiHp(contoh.telepon), "08000000000");
  assert.deepEqual(validasiDataKaryawan(contoh, "2026-12-05"), {});
  assert.deepEqual(cekPengajuanKaryawan(contoh, 0), []);
  assert.deepEqual(cekPengajuanKaryawan({ foto: false }, "perubahan"), ["foto"]);
  assert.deepEqual(cekPengajuanKaryawan({ jenis_rekening: "bank" }, 2), ["bank", "nomor_rekening", "nama_pemilik_rekening"]);
  assert.ok(validasiDataKaryawan({ tanggal_lahir: "2000-02-31", kota: "Kota Bandung" }).tanggal_lahir);
  assert.ok(validasiDataKaryawan({ provinsi: "Jawa Timur", kota: "Kota Bandung" }).kota);
  const csv = '\n\n\nID,Nama,Tampil di Web,Outlet saat ini,Jabatan,Email,NIK,No. KK,Tgl lahir\n' +
    'UJI-01,"Contoh, Mawar",Tidak,CK,Staff,,0000000000000001,ignored,1 Jan 2000';
  const { data } = parseImporKaryawan(csv);
  assert.equal(data[0].nik, contoh.nik);
  assert.equal(data[0].tanggal_lahir, contoh.tanggal_lahir);
  assert.equal(Object.hasOwn(data[0], "kk"), false);
});

test("Termin Tunai dan total jatuh tempo sampai besok", async () => {
  const { labelTermin, ringkasJatuhTempo } = await import("../src/termin-supplier.ts");
  assert.equal(labelTermin(0), "Tunai");
  assert.equal(labelTermin(1), "1 hari");
  assert.deepEqual(ringkasJatuhTempo([
    { jatuhTempo: "2026-12-29", total: 500 },
    { jatuhTempo: "2026-12-31", total: 1000 },
    { jatuhTempo: "2027-01-01", total: 1500 },
    { jatuhTempo: "2027-01-02", total: 2000 },
    { jatuhTempo: null, total: 3000 },
  ], "2026-12-31"), { jumlah: [1, 1, 1], total: 3000 });
});

test("Pembantu outlet memeriksa status dan membaca tautan Google Maps", async () => {
  const { bacaTitikOutlet, koordinatOutlet, labelOutlet, statusOutlet, tautanPetaOutlet } =
    await import("../src/outlet.ts");
  assert.equal(statusOutlet({ aktif: true, lokasi_terisi: true, jam_terisi: true, wallet_terisi: true }), "Buka");
  assert.equal(statusOutlet({ aktif: false, lokasi_terisi: true, jam_terisi: true, wallet_terisi: true }), "Tutup");
  assert.equal(statusOutlet({ aktif: true, lokasi_terisi: false, jam_terisi: true, wallet_terisi: true }), "Belum lengkap");
  assert.equal(labelOutlet("02", "Warujayeng"), "02 Warujayeng");
  assert.equal(koordinatOutlet(null), "");
  assert.equal(tautanPetaOutlet(null), "");
  assert.equal(tautanPetaOutlet({ lintang: -7.6, bujur: 112.0 }), "https://www.google.com/maps?q=-7.6,112");
  assert.deepEqual(
    bacaTitikOutlet("https://www.google.com/maps/place/Uji/@-7.5,111.5,17z/data=!3d-7.6!4d112.0"),
    { lintang: -7.6, bujur: 112 },
  );
  assert.deepEqual(bacaTitikOutlet("https://www.google.co.id/maps?q=-7.65,111.89"), { lintang: -7.65, bujur: 111.89 });
  assert.deepEqual(bacaTitikOutlet("https://maps.google.com/?ll=-7.76,112.19"), { lintang: -7.76, bujur: 112.19 });
  assert.deepEqual(bacaTitikOutlet("https://www.google.com/maps/@-7.8,112.1,17z"), { lintang: -7.8, bujur: 112.1 });
  assert.equal(bacaTitikOutlet("https://maps.app.goo.gl/abc"), null);
  assert.equal(bacaTitikOutlet("ftp://www.google.com/maps/@-7.8,112.1,17z"), null);
  assert.equal(bacaTitikOutlet("https://www.google.com/maps/@99,112.1,17z"), null);
  assert.equal(bacaTitikOutlet("https://www.google.com/maps"), null);
  assert.equal(bacaTitikOutlet("bukan url"), null);
});
