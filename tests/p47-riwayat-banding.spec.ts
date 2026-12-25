import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import type { BarisAbsen, KalenderAbsen } from "../apps/web/app/outlet/riwayat-absen/data";
import { periksaStatusKanan } from "./status-kanan";

const idCrew = "P47-UJI";
const tanggal = "2026-12-28";
const hariIni = "2026-12-29";
const nomor = "BD-20261229-001";
const jam = {
  berlaku_mulai: "1900-01-01", jam_masuk: "09:45", jam_pulang: "21:45",
  toleransi_telat_menit: 5, batas_pulang_cepat_menit: 30, mode_lembur: "per_hari",
} as const;
const dasar: BarisAbsen = {
  tanggal, masuk: null, pulang: null, jadwal: null, perlu_dicek: false, jam,
  atribut: [], izin_hari: null, izin_sebagian: null, sebab_cepat: null, lembur: false,
  fase_banding: "normal", batas_banding: "2027-01-02T16:59:00Z", bagian_kosong: null,
  penolakan: null, bisa_banding_telat: false, banding: [],
};
const kosongPulang: BarisAbsen = { ...dasar, masuk: "09:45", bagian_kosong: "pulang" };

async function akunCrew() {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P47 hanya memakai Supabase lokal.");
  }
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p47-" + kode, "inventory", true);
  const id = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(id)) throw new Error("Akun uji P47 tidak valid.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `begin;
      update public.undangan u set peran='crew' from public.profil p where p.id='${id}' and p.undangan_id=u.id;
      insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
      values ('P47-${kode}','01','Crew Contoh P47','Staff',true,'${id}');
      commit;`,
    stdio: ["pipe", "pipe", "pipe"],
  });
  return storageUji(sesi);
}

const rpc = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json: hasil }));

async function foto(page: Page, nama: string) {
  const folder = process.env.P47_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()?.width}.png`, animations: "disabled", fullPage: true });
}

test("P76 · Riwayat absen kembali ke periode terbaru saat periode pilihan kosong", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await konteks.newPage();
    await rpc(page, "hrd_pengumuman", []);
    await page.route("**/rest/v1/rpc/hrd_riwayat_absen", (route) => {
      const lama = route.request().postDataJSON()?.bulan === "2026-11";
      return route.fulfill({ json: { bulan: lama ? "2026-11" : "2026-12", hari_ini: hariIni,
        pilihan_bulan: ["2026-12", "2026-11"], baris: lama ? [] : [kosongPulang] } satisfies KalenderAbsen });
    });
    await page.goto("/outlet/riwayat-absen/?bulan=2026-11");
    const tabel = page.getByRole("table", { name: "Riwayat absen" });
    await tabel.getByRole("button", { name: "Hapus pencarian dan filter" }).click();
    await expect(page.getByRole("button", { name: "Periode", exact: true })).toContainText("Desember 2026");
    await expect(tabel.getByText("Pulang kosong", { exact: true })).toBeVisible();
  } finally {
    await konteks.close();
  }
});

test("P47 Crew meninjau riwayat dan mengajukan Banding dengan tanggal terikat", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await konteks.newPage();
    await rpc(page, "hrd_pengumuman", []);
    await rpc(page, "hrd_pemberitahuan", { pesan: [], belum: 0 });
    let terkirim = false;
    await page.route("**/rest/v1/rpc/hrd_riwayat_absen", (route) => {
      const bulanLalu = route.request().postDataJSON()?.bulan === "2026-11";
      const kalender: KalenderAbsen = {
        bulan: bulanLalu ? "2026-11" : "2026-12", hari_ini: hariIni, pilihan_bulan: ["2026-12", "2026-11"],
        baris: bulanLalu ? [
          { ...kosongPulang, tanggal: "2026-11-30", fase_banding: "lewat", batas_banding: "2026-12-02T16:59:00Z" },
          { ...dasar, tanggal: "2026-11-29", jadwal: "libur" },
          { ...dasar, tanggal: "2026-11-28", masuk: "07:00", pulang: "15:40",
            jam: { ...jam, jam_masuk: "07:00", jam_pulang: "15:00", mode_lembur: "per_jam" } },
          { ...dasar, tanggal: "2026-11-27", masuk: "09:45", pulang: "21:45", lembur: true },
        ] : [
          { ...kosongPulang, tanggal: hariIni },
          { ...kosongPulang, banding: terkirim ? [{ id: "uji-p47", nomor, status: "Menunggu HRD", rincian: "lupa_absen", tf2: false }] : [] },
          { ...dasar, tanggal: "2026-12-27", masuk: "09:45", pulang: "21:45", perlu_dicek: true },
          { ...dasar, tanggal: "2026-12-26", masuk: "09:51", pulang: "21:45", atribut: ["Apron"] },
          { ...dasar, tanggal: "2026-12-25", masuk: "09:45", pulang: "21:45", lembur: true },
          { ...dasar, tanggal: "2026-12-24", atribut: ["Topi"] },
          ...Array.from({ length: 23 }, (_, i) => ({ ...dasar, tanggal: "2026-12-" + String(23 - i).padStart(2, "0") })),
        ],
      };
      return route.fulfill({ json: kalender });
    });
    await page.route("**/rest/v1/rpc/hrd_m2_konteks", (route) => {
      const dipilih = route.request().postDataJSON().data?.tanggal_banding;
      return route.fulfill({ json: {
        id: idCrew, nama: "Crew Contoh P47", outlet_id: "01", jabatan: "Staff", hari_ini: hariIni,
        batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, nominal_kompensasi: 40000, sakit: {}, rekan: [],
        banding: dipilih ? { ...kosongPulang, tanggal: dipilih } : undefined,
      } });
    });
    await page.route("**/rest/v1/rpc/hrd_m2_ajukan", (route) => {
      expect(route.request().postDataJSON().data).toMatchObject({
        jenis: "banding", rincian: "lupa_absen", tanggal, subjek_id: idCrew, absen_kosong: "pulang", alasan: "Perlu melengkapi jam pulang",
      });
      terkirim = true;
      return route.fulfill({ json: [{ nomor }] });
    });

    await page.goto("/outlet/riwayat-absen/");
    const tabel = page.getByRole("table", { name: "Riwayat absen" });
    const navigasi = page.getByRole("navigation", { name: "Pagination tabel" });
    await periksaStatusKanan(tabel);
    const barisHariIni = tabel.getByRole("row", { name: /29 Des.*Pulang kosong/ });
    await expect(barisHariIni).toBeVisible();
    await expect(barisHariIni.getByRole("button", { name: /Banding/ })).toHaveCount(0);
    await expect(tabel.getByText("Perlu dicek", { exact: true })).toHaveClass(/bg-violet/);
    await expect(tabel.getByText("Belum dicatat").first()).toBeVisible();
    await expect(tabel.getByText("Alpa", { exact: true })).toHaveCount(0);
    await expect(tabel.getByText("Apron")).toHaveCount(0);
    await expect(navigasi).toBeVisible();
    const kartu = page.getByRole("region", { name: "Ringkasan rekap absen" });
    const hadir = kartu.getByRole("region", { name: "Hadir" });
    await expect(hadir).toContainText("2 hari");
    await expect(kartu.getByRole("region", { name: "Total jam" })).toContainText("24 j 0 m");
    await expect(kartu).not.toContainText("Lembur");
    await expect(tabel.getByRole("row", { name: /25 Des.*Lembur/ })).toBeVisible();
    const ukuran = await tabel.locator("..").evaluate((el) => ({ luar: el.clientWidth, isi: el.scrollWidth }));
    if (page.viewportSize()!.width === 360) expect(ukuran.isi).toBeGreaterThan(ukuran.luar);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await foto(page, "riwayat");

    await page.getByRole("button", { name: "Periode" }).click();
    await page.getByRole("button", { name: "November 2026" }).click();
    await expect(tabel.getByText("Libur", { exact: true })).toBeVisible();
    await expect(tabel.getByLabel("Lewat batas banding")).toBeVisible();
    await expect(navigasi).toHaveCount(0);
    await expect(tabel.getByRole("button", { name: /Banding/ })).toHaveCount(0);
    await expect(hadir).toContainText("2 hari");
    await expect(kartu).toContainText(/Telat\s*0 kali/);
    await expect(tabel.getByRole("row", { name: /28 Nov.*Lembur/ })).toBeVisible();
    await foto(page, "riwayat-lewat-batas");

    await page.getByRole("button", { name: "Periode" }).click();
    await page.getByRole("button", { name: "Desember 2026" }).click();
    await tabel.getByRole("button", { name: /Banding.*28 Des/ }).click();
    const popup = page.getByRole("dialog", { name: "Banding absensi" });
    await expect(popup).toBeVisible();
    await expect(page).toHaveURL(/\/outlet\/riwayat-absen\/$/);
    await expect(popup.getByText("Yang kosong · Jam pulang")).toBeVisible();
    await expect(popup.getByText("Pengaju · Crew Contoh P47")).toBeVisible();
    await expect(popup.getByText("Terkunci")).toBeVisible();
    await foto(page, "form-banding");
    await popup.getByLabel("Alasan").fill("Perlu melengkapi jam pulang");
    await popup.getByRole("button", { name: "Kirim banding" }).click();
    await expect(popup).toBeHidden();
    const pesan = page.getByText("Pengajuan terkirim · " + nomor);
    await expect(pesan).toBeVisible();
    await expect(pesan).toHaveCount(1);
    await expect(tabel.getByText("Menunggu banding", { exact: true })).toBeVisible();
    await page.reload();
    await expect(tabel.getByText("Menunggu banding", { exact: true })).toBeVisible();
    await expect(pesan).toHaveCount(0);

    await page.goto("/outlet/banding/");
    await expect(page.getByText("Tidak ada catatan yang bisa dibanding pada tanggal ini.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Kirim banding" })).toBeDisabled();
  } finally {
    await konteks.close();
  }
});

test("P47 tautan lama ?dari=riwayat mengirim Banding dan kembali ke bulan yang sama", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await konteks.newPage();
    let terkirim = false;
    await rpc(page, "hrd_pengumuman", []);
    await page.route("**/rest/v1/rpc/hrd_riwayat_absen", (route) => route.fulfill({
      json: {
        bulan: "2026-12", hari_ini: hariIni, pilihan_bulan: ["2026-12"],
        baris: [{ ...kosongPulang, banding: terkirim ? [{ id: "uji-p47-lama", nomor, status: "Menunggu HRD", rincian: "lupa_absen", tf2: false }] : [] }],
      } satisfies KalenderAbsen,
    }));
    await page.route("**/rest/v1/rpc/hrd_m2_konteks", (route) => {
      const dipilih = route.request().postDataJSON().data?.tanggal_banding;
      return route.fulfill({ json: {
        id: idCrew, nama: "Crew Contoh P47", outlet_id: "01", jabatan: "Staff", hari_ini: hariIni,
        batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, nominal_kompensasi: 0, sakit: {}, rekan: [],
        banding: dipilih ? { ...kosongPulang, tanggal: dipilih } : undefined,
      } });
    });
    await page.route("**/rest/v1/rpc/hrd_m2_ajukan", (route) => {
      terkirim = true;
      return route.fulfill({ json: [{ nomor }] });
    });
    await page.goto("/outlet/banding/?tanggal=" + tanggal + "&dari=riwayat&rincian=lupa_absen");
    await expect(page.getByRole("heading", { name: "Banding absensi" })).toBeVisible();
    await expect(page.getByText("Yang kosong · Jam pulang")).toBeVisible();
    await expect(page.getByRole("link", { name: "Kembali ke Riwayat absen" })).toBeVisible();
    await page.getByLabel("Alasan").fill("Kirim dari tautan lama");
    await page.getByRole("button", { name: "Kirim banding" }).click();
    await expect(page).toHaveURL(/riwayat-absen\/\?bulan=2026-12$/);
    await expect(page.getByText("Pengajuan terkirim · " + nomor)).toBeVisible();
  } finally {
    await konteks.close();
  }
});

async function gulirMentok(tabel: Locator) {
  await tabel.evaluate((el) => {
    for (let wadah = el.parentElement; wadah; wadah = wadah.parentElement) {
      if (/^(auto|scroll)$/.test(getComputedStyle(wadah).overflowY)) {
        wadah.scrollTo({ top: wadah.scrollHeight, behavior: "instant" });
      }
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  });
}

async function ukurPagination(nav: Locator, info: TestInfo, tahap: string) {
  await expect(nav).toHaveCount(1);
  const hasil = await nav.evaluate((el) => {
    const viewport = { kiri: 0, atas: 0, kanan: document.documentElement.clientWidth, bawah: innerHeight };
    const wadah = [];
    for (let induk = el.parentElement; induk; induk = induk.parentElement) {
      const gaya = getComputedStyle(induk);
      const potongX = /^(auto|scroll|hidden|clip|overlay)$/.test(gaya.overflowX);
      const potongY = /^(auto|scroll|hidden|clip|overlay)$/.test(gaya.overflowY);
      if (!potongX && !potongY) continue;
      const kotak = induk.getBoundingClientRect();
      const kiri = kotak.left + induk.clientLeft;
      const atas = kotak.top + induk.clientTop;
      wadah.push({
        elemen: induk.getAttribute("data-slot") ?? induk.tagName.toLowerCase(),
        potongX, potongY, kiri, atas, kanan: kiri + induk.clientWidth, bawah: atas + induk.clientHeight,
      });
    }
    const batas = wadah.reduce((b, w) => ({
      kiri: w.potongX ? Math.max(b.kiri, w.kiri) : b.kiri,
      kanan: w.potongX ? Math.min(b.kanan, w.kanan) : b.kanan,
      atas: w.potongY ? Math.max(b.atas, w.atas) : b.atas,
      bawah: w.potongY ? Math.min(b.bawah, w.bawah) : b.bawah,
    }), viewport);
    const kontrol = Array.from(el.querySelectorAll("button,[role=combobox]"), (tombol) => {
      const { left, top, right, bottom, width, height } = tombol.getBoundingClientRect();
      return { label: tombol.getAttribute("aria-label"), left, top, right, bottom, width, height,
        terpotong: Math.max(batas.kiri - left, batas.atas - top, right - batas.kanan, bottom - batas.bawah, 0) };
    });
    return { viewport, wadah, batas, kontrol, jarakBawah: batas.bawah - el.getBoundingClientRect().bottom };
  });
  await info.attach("pagination-" + tahap, { body: JSON.stringify(hasil), contentType: "application/json" });
  expect(hasil.wadah.length, tahap).toBeGreaterThan(0);
  expect(hasil.kontrol, tahap).toHaveLength(5);
  for (const { label, width, height, terpotong } of hasil.kontrol) {
    expect(width, tahap + " · " + label).toBeGreaterThan(0);
    expect(height, tahap + " · " + label).toBeGreaterThan(0);
    expect(terpotong, tahap + " · " + label).toBeLessThanOrEqual(0.5);
  }
  // Toleransi setengah piksel untuk pembulatan batas subpiksel di browser.
  expect(hasil.jarakBawah, tahap).toBeGreaterThanOrEqual(15.5);
}

for (const jumlah of [25, 26, 117]) {
  test(`P105 · kartu kehadiran dan pagination Riwayat absen untuk ${jumlah} baris`, async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
    try {
      const page = await konteks.newPage();
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: 720 });
      await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
      const baris = Array.from({ length: jumlah }, (_, i): BarisAbsen => ({
        ...dasar, tanggal: new Date(Date.UTC(2026, 11, 31 - i)).toISOString().slice(0, 10),
        jadwal: "libur",
      }));
      Object.assign(baris[0], { jadwal: "masuk", masuk: "09:45", pulang: "21:45", lembur: true });
      Object.assign(baris[1], { jadwal: "masuk", masuk: "09:51", pulang: "21:45" });
      Object.assign(baris[2], { jadwal: "masuk", bagian_kosong: "keduanya" });
      Object.assign(baris[3], { jadwal: "masuk", izin_hari: "pribadi" });
      Object.assign(baris[4], { jadwal: "masuk", izin_hari: "sakit" });
      Object.assign(baris[5], { jadwal: "masuk", masuk: "09:45", pulang: "21:45", perlu_dicek: true,
        penolakan: "foto_ditolak", banding: [
          { id: "p105-banding", nomor, status: "Disetujui", rincian: "penolakan_absen", tf2: false },
        ],
      });
      const kalender = { bulan: "2026-12", hari_ini: "2026-12-31", pilihan_bulan: ["2026-12"], baris };
      await rpc(page, "hrd_riwayat_absen", kalender);
      await page.goto("/outlet/riwayat-absen/");
      const kartu = page.getByRole("region", { name: "Ringkasan rekap absen", exact: true });
      const tabel = page.getByRole("table", { name: "Riwayat absen", exact: true });
      const barisTabel = tabel.locator("tbody tr");
      const pagination = page.getByRole("navigation", { name: "Pagination tabel", exact: true });
      await expect(kartu.getByRole("region", { name: "Hadir" })).toContainText("3 hari");
      await expect(kartu.getByRole("region", { name: "Total jam" })).toContainText("36 j 0 m");
      await expect(kartu).toContainText(/2 tepat waktu.*Telat\s*1 kali · 6 mnt/);
      for (const status of ["Alpa", "Izin", "Sakit"]) {
        await expect(kartu.locator("dl div").filter({ has: page.getByText(status, { exact: true }) })
          .locator("dd")).toHaveText("1");
      }
      await expect(kartu).not.toContainText("Lembur");
      await expect(tabel.getByText("Lembur", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Periode", exact: true })).toContainText("Desember 2026");
      await expect(barisTabel).toHaveCount(25);
      if (jumlah === 25) await expect(pagination).toHaveCount(0);
      else {
        await expect(pagination).toContainText("1 dari " + Math.ceil(jumlah / 25));
        await ukurPagination(pagination, info, "awal");
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      if (lebar === 360) {
        expect(await tabel.locator("..").evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      }

      if (process.env.P105_BUKTI && info.project.name.startsWith("chromium")) {
        const folder = "docs/modul/hrd/qa-screenshot/p105";
        await mkdir(folder, { recursive: true });
        for (const tema of ["terang", "gelap"]) {
          await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "gelap");
          await page.screenshot({ path: `${folder}/riwayat-${jumlah}-${lebar}-${tema}.png`, animations: "disabled" });
        }
      }
      await gulirMentok(tabel);
      if (jumlah === 25) {
        await expect(pagination).toHaveCount(0);
        return;
      }
      await ukurPagination(pagination, info, "mentok");
      const terakhir = pagination.getByRole("button", { name: "Halaman terakhir", exact: true });
      await terakhir.click();
      await expect(barisTabel).toHaveCount(jumlah % 25);
      await expect(kartu.getByRole("region", { name: "Hadir" })).toContainText("3 hari");
      await ukurPagination(pagination, info, "terakhir-25");

      const pemilih = pagination.getByRole("combobox", { name: "Baris per halaman" });
      await pemilih.click();
      await page.getByRole("option", { name: "50", exact: true }).click();
      await expect(pemilih).toContainText("50");
      await expect(pagination).toContainText("1 dari " + Math.ceil(jumlah / 50));
      await expect(barisTabel).toHaveCount(Math.min(jumlah, 50));
      await ukurPagination(pagination, info, "ukuran-50");
      if (jumlah > 50) {
        await terakhir.click();
        await expect(barisTabel).toHaveCount(jumlah % 50);
        await ukurPagination(pagination, info, "terakhir-50");
        await pagination.getByRole("button", { name: "Halaman pertama", exact: true }).click();
        await expect(barisTabel).toHaveCount(50);
        await ukurPagination(pagination, info, "kembali-50");
      } else {
        await expect(terakhir).toBeDisabled();
      }
    } finally {
      await konteks.close();
    }
  });
}

test("P47 tepi daftar Riwayat absen mengikuti Supplier", async ({ browser }, info) => {
  const crew = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  const inventory = await browser.newContext({ ...info.project.use, storageState: await storagePeran("inventory") });
  try {
    const riwayat = await crew.newPage();
    const supplier = await inventory.newPage();
    await rpc(riwayat, "hrd_riwayat_absen", {
      bulan: "2026-12", hari_ini: hariIni, pilihan_bulan: ["2026-12"],
      baris: [kosongPulang, { ...dasar, tanggal: "2026-12-27", atribut: ["Topi", "Apron", "Sarung tangan", "Sepatu"] }],
    });
    await Promise.all([riwayat.goto("/outlet/riwayat-absen/"), supplier.goto("/central-kitchen/supplier/")]);
    async function posisi(page: Page, nama: string) {
      const tabel = page.getByRole("table", { name: nama });
      const heading = page.getByRole("heading", { level: 1, name: nama });
      const filter = page.getByRole("toolbar", { name: /Pencarian dan filter/ });
      await expect(tabel).toBeVisible();
      await expect(filter).toBeVisible();
      const [t, h, f] = await Promise.all([tabel.boundingBox(), heading.boundingBox(), filter.boundingBox()]);
      return { tabel: t!.x - h!.x, filter: f!.x - h!.x };
    }
    const kartu = riwayat.getByRole("region", { name: "Ringkasan rekap absen" });
    await expect(kartu).toBeVisible();
    await expect(kartu.getByRole("region", { name: "Hadir", exact: true })).toHaveText("Hadir0 hari");
    await expect(kartu).toContainText("Total jam");
    await expect(kartu).not.toContainText("Lembur");
    await expect(riwayat.getByRole("region", { name: "Pelanggaran atribut" })).toHaveCount(0);
    await expect(riwayat.getByRole("columnheader", { name: "Atribut" })).toHaveCount(0);
    const [layarRiwayat, layarSupplier] = await Promise.all([posisi(riwayat, "Riwayat absen"), posisi(supplier, "Supplier")]);
    expect(Math.abs(layarRiwayat.tabel - layarSupplier.tabel)).toBeLessThanOrEqual(2);
    expect(Math.abs(layarRiwayat.filter - layarSupplier.filter)).toBeLessThanOrEqual(2);
  } finally {
    await Promise.all([crew.close(), inventory.close()]);
  }
});

const tautanBanding = "590332b1-79a8-4030-b339-16697f03f149";
const pemberitahuan = "8c845e5f-39cd-481c-a994-236ec40220b6";
const ajuanP47 = {
  id: tautanBanding, nomor, jenis: "banding", rincian: "lupa_absen", status: "Menunggu HRD",
  tanggal, nama: "Crew Contoh P47", outlet: "Outlet Contoh", alasan: "Perlu melengkapi jam pulang",
  absen_kosong: "pulang", nominal: null, bukti: [], cek_sistem: "Menunggu data absen",
};

for (const peran of ["crew", "hrd"] as const) {
  test("P47 lonceng membuka Banding yang tepat untuk " + peran, async ({ browser }, info) => {
    const crew = peran === "crew";
    const storage = crew ? await akunCrew() : storageUji(await sesiUji("qa-p47-hrd-" + randomUUID(), "hrd", true));
    const konteks = await browser.newContext({ ...info.project.use, storageState: storage });
    try {
      const page = await konteks.newPage();
      const jalur = crew ? "/outlet/pengajuan-saya/" : "/head-office/verifikasi-pengajuan/";
      const judul = crew ? "Pengajuan saya" : "Verifikasi pengajuan";
      const kabar = crew ? "Hasil banding" : "Banding baru";
      const ajuan = crew ? { ...ajuanP47, status: "Disetujui" } : ajuanP47;
      await rpc(page, "hrd_pengumuman", []);
      await rpc(page, "hrd_m2_daftar", [
        { ...ajuan, id: "Banding-lain", nomor: "BD-20261228-002", alasan: "Catatan dari baris yang berbeda" },
        ajuan,
      ]);
      await rpc(page, "hrd_pemberitahuan", { belum: 1, pesan: [{
        id: pemberitahuan, judul: kabar, teks: "Pengajuan " + nomor,
        alamat: jalur + "?banding=" + tautanBanding, dikirim: "2026-12-28T14:00:00Z", dibaca: null,
      }] });
      let baca = 0;
      await page.route("**/rest/v1/rpc/hrd_baca_pemberitahuan", (route) => {
        expect(route.request().postDataJSON()).toMatchObject({ id: pemberitahuan });
        baca++;
        return route.fulfill({ json: null });
      });
      await page.goto(jalur);
      await expect(page.getByRole("table", { name: judul })).toBeVisible();
      await page.getByRole("button", { name: "Pengumuman, 1 belum dibaca" }).click();
      await page.getByRole("link", { name: new RegExp(kabar) }).click();
      await expect(page).toHaveURL(new RegExp("banding=" + tautanBanding));
      const detail = page.getByRole("dialog", { name: judul });
      await expect(detail.getByText("Perlu melengkapi jam pulang")).toBeVisible();
      await expect(detail.getByText("Catatan dari baris yang berbeda")).toHaveCount(0);
      expect(baca).toBe(1);
      await foto(page, "lonceng-" + peran);
      if (!crew) {
        await detail.getByRole("button", { name: "Setujui" }).click();
        await expect(page.getByRole("dialog", { name: "Setujui pengajuan" }).getByText(ajuan.alasan)).toBeVisible();
        await page.getByRole("button", { name: "Batal", exact: true }).click();
      } else {
        await detail.getByRole("button", { name: "Tutup" }).click();
      }
      await expect(page).not.toHaveURL(/banding=/);
      if (crew) {
        await page.getByRole("button", { name: "Lihat " + nomor }).click();
        await expect(detail.getByText(ajuan.alasan)).toBeVisible();
      }
    } finally {
      await konteks.close();
    }
  });
}
