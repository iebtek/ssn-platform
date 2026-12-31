import fs from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { areaPeran, crew, menuItems, menuPath, outlet, workspaceAwal } from "./workspaces.ts";

const repo = new URL("../../../../", import.meta.url);
const kirimMutasiPage = fs.readFileSync(new URL("apps/web/app/outlet/kirim-mutasi/page.tsx", repo), "utf8");
const kirimMutasiSql = fs.readFileSync(new URL("supabase/migrations/20261230010000_p176f_kirim_mutasi_outlet.sql", repo), "utf8");
const terimaMutasiSql = fs.readFileSync(new URL("supabase/migrations/20261230080000_p176g_terima_mutasi_outlet.sql", repo), "utf8")
  + "\n" + fs.readFileSync(new URL("supabase/migrations/20261230090000_p176g_koreksi_terima_mutasi.sql", repo), "utf8");

const peranDaftar = [undefined, "owner", "manager", "hrd", "crew", "finance", "logistik", "inventory", "purchasing"];
const tersembunyiPengajuan = new Set(["Perizinan", "Banding", "Kompensasi"]);
const urut = (daftar) => [...daftar].sort();

// Aturan akses ruang Crew sebelum P161 untuk memastikan paritas semua peran dan penanda.
function aturanLama(peran, tertaut, bolehKompensasi) {
  const crew = peran === "crew";
  const pengelola = peran && ["owner", "manager", "hrd"].includes(peran);
  const bolehFreelance = crew || (peran === "owner" && tertaut);
  const punya = pengelola || tertaut || crew;
  const terlihat = ["Payslip saya", "Data diri"];
  const rute = ["Payslip saya", "Data diri"];
  if (peran === "owner" || peran === "manager") {
    terlihat.push("Daftar Outlet");
    rute.push("Daftar Outlet");
  }
  if (["owner", "manager", "purchasing", "finance"].includes(peran)) {
    terlihat.push("Bahan Baku", "Supplier", "Purchase Order", "Faktur Pembelian", "Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang");
    rute.push("Bahan Baku", "Supplier", "Purchase Order", "Faktur Pembelian", "Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang");
  } else if (crew) {
    terlihat.push("Inventori Stok", "Stok Opname", "Terima Mutasi", "Stok Terbuang", "Faktur Pembelian");
    rute.push("Inventori Stok", "Stok Opname", "Terima Mutasi", "Stok Terbuang", "Faktur Pembelian");
  }
  if (["owner", "manager", "purchasing"].includes(peran)) {
    terlihat.push("Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket");
    rute.push("Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket");
  }
  if (punya) {
    terlihat.push("Panduan");
    rute.push("Panduan", "SPK", "Onboarding", "Onboarding Tim");
    if (crew || peran === "owner" || (pengelola && tertaut)) {
      terlihat.push("Riwayat absen", "Jadwal");
      rute.push("Riwayat absen", "Jadwal", "Absen");
      if (bolehFreelance) rute.push("Freelance");
    }
    if (crew || peran === "owner" || (pengelola && tertaut) || bolehKompensasi) {
      terlihat.push("Pengajuan saya");
      rute.push("Pengajuan saya");
      if (crew || pengelola) {
        terlihat.push("Perizinan", "Banding");
        rute.push("Perizinan", "Banding");
      }
      if (bolehKompensasi) {
        terlihat.push("Kompensasi");
        rute.push("Kompensasi");
      }
    }
    if (crew || peran === "owner") {
      terlihat.push("Lapor kerusakan");
      rute.push("Lapor kerusakan");
    }
  }
  return { terlihat: terlihat.filter((nama) => !tersembunyiPengajuan.has(nama)), rute };
}

for (const peran of peranDaftar) {
  for (const tertaut of [false, true]) {
    for (const bolehKompensasi of [false, true]) {
      test(`${peran ?? "tanpa peran"}, tertaut = ${tertaut}, kompensasi = ${bolehKompensasi}`, () => {
        const areas = areaPeran(peran, tertaut, bolehKompensasi);
        const ruangCrew = areas.find(({ slug }) => slug === crew.slug);
        const ruangOutlet = areas.find(({ slug }) => slug === outlet.slug);
        const diharapkan = aturanLama(peran, tertaut, bolehKompensasi);
        const menuOutlet = new Set(["Daftar Outlet", "Bahan Baku", "Supplier", "Purchase Order", "Faktur Pembelian", "Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang", "Produk Utama", "Produk Ekstra", "Produk Paket", "Master Resep"]);
        const terlihat = [ruangCrew, ruangOutlet].filter(Boolean).flatMap((ruang) => menuItems(ruang, false));
        const semua = [ruangCrew, ruangOutlet].filter(Boolean).flatMap((ruang) => menuItems(ruang, true));
        assert.ok(ruangCrew.groups.every((g) => g.children?.length && ["Aktivitas", "Akun"].includes(g.name)));
        assert.deepEqual(urut(menuItems(ruangCrew, false).map(({ name }) => name)),
          urut(diharapkan.terlihat.filter((name) => !menuOutlet.has(name))));
        const diharapkanOutlet = diharapkan.terlihat.filter((name) => menuOutlet.has(name));
        assert.equal(Boolean(ruangOutlet), diharapkanOutlet.length > 0);
        if (ruangOutlet) {
          assert.ok(ruangOutlet.groups.every((g) => g.children?.length));
          assert.deepEqual(urut(menuItems(ruangOutlet, false).map(({ name }) => name)), urut(diharapkanOutlet));
        }
        assert.deepEqual(urut(terlihat.map(({ name }) => name)), urut(diharapkan.terlihat));
        assert.deepEqual(urut(semua.map(({ name }) => name)), urut(diharapkan.rute));
        assert.equal(
          terlihat.some(({ name }) => name === "Daftar Outlet"),
          peran === "owner" || peran === "manager",
        );
        for (const nama of tersembunyiPengajuan) {
          assert.ok(!terlihat.some(({ name }) => name === nama), nama + " tidak tampil di menu/pencarian");
        }
        if (!bolehKompensasi) {
          assert.ok(!semua.some(({ name }) => name === "Kompensasi"));
        }
        for (const item of semua.filter(({ name }) => tersembunyiPengajuan.has(name))) {
          assert.equal(item.group.name, "Aktivitas");
        }
      });
    }
  }
}

test("susunan kelompok P161 dan P164", () => {
  const ruangCrew = areaPeran("crew", true, true).find(({ slug }) => slug === crew.slug);
  assert.deepEqual(ruangCrew.groups, [
    { name: "Aktivitas", children: ["Panduan", "Riwayat absen", "Jadwal", "Pengajuan saya", "Lapor kerusakan"] },
    { name: "Akun", children: ["Payslip saya", "Data diri"] },
  ]);
  const manager = areaPeran("manager", true).find(({ slug }) => slug === crew.slug);
  assert.ok(!menuItems(manager, true).some(({ name }) => name === "Lapor kerusakan"));
  const finance = areaPeran("finance", false);
  assert.deepEqual(finance.find(({ slug }) => slug === crew.slug).groups, [
    { name: "Akun", children: ["Payslip saya", "Data diri"] },
  ]);
  assert.deepEqual(finance.find(({ slug }) => slug === outlet.slug).groups, [
    { name: "Data Utama", children: ["Bahan Baku", "Supplier"] },
    { name: "Stok", children: ["Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang"] },
    { name: "Pengadaan", children: ["Purchase Order", "Faktur Pembelian"] },
  ]);
  const purchasing = areaPeran("purchasing", false).find(({ slug }) => slug === outlet.slug);
  assert.deepEqual(purchasing.groups, [
    { name: "Data Utama", children: ["Bahan Baku", "Supplier"] },
    { name: "Stok", children: ["Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang"] },
    { name: "Produk", children: ["Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket"] },
    { name: "Pengadaan", children: ["Purchase Order", "Faktur Pembelian"] },
  ]);
});

test("Kompensasi tetap mengikuti penanda yang sudah ada", () => {
  assert.ok(menuItems(areaPeran("crew", true, true)[0]).some(({ name }) => name === "Kompensasi"));
  assert.ok(!menuItems(areaPeran("crew", true, true)[0], false).some(({ name }) => name === "Kompensasi"));
  assert.ok(!menuItems(areaPeran("crew", true, false)[0]).some(({ name }) => name === "Kompensasi"));
});

test("Crew mendapat Terima Mutasi tetapi tidak Kirim Mutasi", () => {
  const items = areaPeran("crew", true, true).flatMap((ruang) => menuItems(ruang, true));
  assert.ok(!items.some(({ name, path }) => name === "Kirim Mutasi" || path === "/outlet/kirim-mutasi/"));
  assert.ok(items.some(({ name, path }) => name === "Terima Mutasi" && path === "/outlet/terima-mutasi/"));
  const ruangOutlet = areaPeran("crew").find(({ slug }) => slug === outlet.slug);
  assert.deepEqual(ruangOutlet.groups.find(({ name }) => name === "Stok")?.children, ["Inventori Stok", "Stok Opname", "Terima Mutasi", "Stok Terbuang"]);
});

test("Crew ditolak sebelum halaman memanggil RPC Kirim Mutasi", () => {
  assert.match(kirimMutasiPage, /if \(!\["owner", "manager", "purchasing", "finance"\]\.includes\(peran\)\) return null;/);
  assert.doesNotMatch(kirimMutasiPage, /"finance", "crew"/);
});

test("Gerbang server menolak Crew dan tetap memberi Finance baca saja", () => {
  assert.match(kirimMutasiSql, /peran not in \('owner','manager','purchasing','finance'\) or \(p_tulis and peran='finance'\)/);
  assert.match(kirimMutasiSql, /p_void and peran not in \('owner','manager','purchasing'\)/);
  assert.doesNotMatch(kirimMutasiSql, /peran='crew'/);
});

test("P176-G menambahkan Terima Mutasi dan Crew boleh mengelola tanpa menutup sisa", () => {
  assert.match(terimaMutasiSql, /create table outlet\.terima_mutasi/);
  assert.match(terimaMutasiSql, /create function public\.outlet_simpan_terima_mutasi/);
  assert.match(terimaMutasiSql, /create function public\.outlet_aksi_terima_mutasi/);
  assert.match(terimaMutasiSql, /peran='crew'/);
  assert.match(terimaMutasiSql, /p_void and peran not in \('owner','manager','purchasing','crew'\)/);
  assert.match(terimaMutasiSql, /public\.peran_saya\(\) not in \('owner','manager','purchasing'\)/);
  assert.match(terimaMutasiSql, /create or replace function public\.outlet_aksi_kirim_mutasi/);
  assert.match(terimaMutasiSql, /kirim_mutasi_sisa/);
});

test("Semua RPC P176-F melewati gerbang akses", () => {
  const rpc = ["outlet_opsi_kirim_mutasi", "outlet_daftar_kirim_mutasi", "outlet_detail_kirim_mutasi", "outlet_simpan_kirim_mutasi", "outlet_aksi_kirim_mutasi"];
  for (const nama of rpc) {
    const badan = kirimMutasiSql.match(new RegExp(`create function public\\.${nama}\\([\\s\\S]*?(?=\\ncreate function |\\nrevoke all |$)`))?.[0] ?? "";
    assert.match(badan, /periksa_kirim_mutasi\(/, `${nama} harus memeriksa akses`);
  }
  assert.match(kirimMutasiSql, /outlet_detail_kirim_mutasi\(data\|\|jsonb_build_object\('cetak',true\)\)/);
});

test("beranda awal mengikuti peran aktif dan ruang kerja yang diizinkan", () => {
  const tujuan = {
    owner: "head-office", manager: "head-office", hrd: "head-office", logistik: "head-office",
    finance: "head-office", inventory: "central-kitchen", purchasing: "central-kitchen", crew: "outlet",
  };
  for (const [peran, slug] of Object.entries(tujuan)) {
    assert.equal(workspaceAwal(areaPeran(peran), peran).slug, slug, peran);
  }
});

test("akun yang hanya memiliki Outlet mendarat di Inventori Stok", () => {
  const ruangOutlet = areaPeran("crew").find(({ slug }) => slug === outlet.slug);
  const awal = workspaceAwal([ruangOutlet], "crew");
  assert.equal(awal, ruangOutlet);
  assert.equal(menuPath(awal, awal.home), "/outlet/inventori-stok/");
});

test("kepemilikan tautan langsung membedakan Crew dan Outlet pada jalur lama", () => {
  const ruang = areaPeran("owner", true, true);
  const tujuan = {
    "/outlet/": crew,
    "/outlet/panduan/": crew,
    "/outlet/absen/": crew,
    "/outlet/daftar-outlet/": outlet,
    "/outlet/bahan-baku/": outlet,
    "/outlet/supplier/": outlet,
    "/outlet/inventori-stok/": outlet,
    "/outlet/stok-opname/": outlet,
  };
  for (const [alamat, diharapkan] of Object.entries(tujuan)) {
    const ditemukan = ruang.filter((space) =>
      menuPath(space, space.home) === alamat || menuItems(space).some(({ path }) => path === alamat));
    assert.deepEqual(ditemukan.map(({ slug }) => slug), [diharapkan.slug], alamat);
  }
});
