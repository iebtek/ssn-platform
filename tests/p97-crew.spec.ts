import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { sqlP91 } from "./p91-lokal";

async function temaTerang(page: Page) {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 720 });
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
}

async function buktiAbsensi(page: Page, nama: string) {
  const folder = process.env.P97_BUKTI_ABSENSI;
  if (!folder) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-terang.png", animations: "disabled" });
}

for (const peran of ["owner", "manager", "hrd"] as const) {
  test(`${peran} tertaut membuka absen dari Beranda dan Pengajuan dari menu Crew`, async ({ browser }, info) => {
    test.setTimeout(25_000);
    const kode = randomUUID().slice(0, 8);
    const akun = await sesiUji("qa-p97-crew-" + kode, peran, true);
    sqlP91(`insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
      select 'P97-'||(d->>'kode'), (d->>'uid')::uuid,'03','Karyawan Contoh','Staff',true from fixture`, { kode, uid: akun.user.id });
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
    try {
      const respons = page.waitForResponse("**/rpc/hrd_absen_hari");
      await page.goto("/outlet/");
      const tombolMenu = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
      if (await tombolMenu.getAttribute("aria-expanded") === "false") await tombolMenu.click();
      const menu = page.getByRole("navigation", { name: "Menu Crew", exact: true });
      const absensi = menu.getByRole("button", { name: "Absensi", exact: true });
      if (await absensi.getAttribute("aria-expanded") === "false") await absensi.click();
      await expect(menu.getByRole("link", { name: "Absen", exact: true })).toHaveCount(0);
      expect((await (await respons).json()).id).toBe("P97-" + kode);
      const laci = page.getByRole("dialog", { name: "Menu workspace" });
      if (await laci.isVisible()) await laci.getByRole("button", { name: "Tutup menu", exact: true }).click();
      await expect(page.getByRole("region", { name: "Jam kerja hari ini" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Absenkan teman / freelance", exact: true })).toHaveCount(peran === "owner" ? 1 : 0);
      if (await tombolMenu.getAttribute("aria-expanded") === "false") await tombolMenu.click();
      const pengajuan = menu.getByRole("button", { name: "Pengajuan", exact: true });
      if (await pengajuan.getAttribute("aria-expanded") === "false") await pengajuan.click();
      await menu.getByRole("link", { name: "Pengajuan saya", exact: true }).click();
      await expect(page.getByRole("table", { name: "Pengajuan saya" })).toBeVisible();
      await expect(page.getByText("Belum ada pengajuan", { exact: true })).toBeVisible();
      if (await tombolMenu.getAttribute("aria-expanded") === "false") await tombolMenu.click();
      await expect(menu.getByRole("link", { name: "Lapor kerusakan", exact: true })).toHaveCount(peran === "owner" ? 1 : 0);
      await page.goto("/outlet/perizinan/");
      await expect(page.getByRole("heading", { name: "Perizinan baru", exact: true })).toBeVisible();
      if (await laci.isVisible()) await laci.getByRole("button", { name: "Tutup menu", exact: true }).click();
      if (peran === "owner") {
        await page.keyboard.press("Control+k");
        const cari = page.getByRole("dialog", { name: "Cari menu" });
        await cari.getByPlaceholder("Cari menu…").fill("Jadwal");
        await cari.getByRole("option", { name: "Jadwal", exact: true }).click();
        await expect(page.getByRole("table", { name: "Jadwal Outlet" })).toBeVisible();
      }
      await page.goto("/outlet/freelance/");
      if (peran === "owner") {
        await expect(page.getByRole("table", { name: "Freelance" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Daftar freelance baru" })).toHaveCount(0);
      } else {
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      }
    } finally {
      await page.context().close();
      sqlP91("delete from hrd.karyawan where id='P97-'||(select d->>'kode' from fixture)", { kode });
    }
  });
}

test("Owner tanpa tautan tetap bisa membuka menu yang membutuhkan karyawan", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p97-owner-" + randomUUID(), "owner", true);
  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await temaTerang(page);
    for (const alamat of ["absen", "riwayat-absen", "jadwal", "pengajuan-saya", "data-diri", "payslip-saya"]) {
      await page.goto("/outlet/" + alamat + "/");
      await expect(page.getByText("Akun ini belum tertaut ke data karyawan", { exact: true })).toBeVisible();
      if (alamat === "absen") {
        const utama = page.getByRole("main");
        const kartu = utama.locator('[data-slot="card"]').filter({ hasText: "Akun ini belum tertaut ke data karyawan" });
        await expect(kartu.getByRole("status")).toHaveText("Akun ini belum tertaut ke data karyawan");
        await expect(kartu.getByRole("link")).toHaveCount(0);
        await expect(utama.getByRole("alert")).toHaveCount(0);
        if (info.project.name.startsWith("chromium")) await buktiAbsensi(page, "absen-belum-tertaut");
      }
    }
  } finally { await page.context().close(); }
});

for (const [rute, peran, judul, catatan] of [
  ["absen", "owner", "Absen", "Absen melalui aplikasi"],
  ["riwayat-absen", "manager", "Riwayat absen", "Riwayat absen di halaman ini"],
  ["jadwal", "hrd", "Jadwal", "Jadwal di halaman ini"],
] as const) {
  test("Kantor Pusat mendapat kartu kosong pada " + rute, async ({ browser }, info) => {
    const kode = randomUUID().slice(0, 8);
    const akun = await sesiUji("qa-p97-ho-" + kode, peran, true);
    sqlP91(`insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
      select 'P97-HO-'||(d->>'kode'),(d->>'uid')::uuid,'HO','Karyawan Contoh','Staff',true from fixture`, { kode, uid: akun.user.id });
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
    try {
      await temaTerang(page);
      await page.goto("/outlet/" + rute + "/");
      const utama = page.getByRole("main");
      const kartu = utama.locator('[data-slot="card"]').filter({ hasText: judul + " tidak tersedia" });
      await expect(kartu.getByText(judul + " tidak tersedia", { exact: true })).toBeVisible();
      await expect(kartu.getByText("Akun ini tercatat sebagai karyawan Kantor Pusat. " + catatan
        + " hanya untuk tim Outlet dan Central Kitchen.", { exact: true })).toBeVisible();
      await expect(utama.getByRole("alert")).toHaveCount(0);
      await expect(utama.getByRole("button", { name: "Coba lagi" })).toHaveCount(0);
      await expect(kartu.getByRole("link")).toHaveCount(rute === "absen" ? 1 : 0);
      if (info.project.name.startsWith("chromium")) await buktiAbsensi(page, rute + "-kantor-pusat");
      if (rute === "absen") {
        await kartu.getByRole("link", { name: "Buka Pengajuan saya", exact: true }).click();
        await expect(page.getByRole("table", { name: "Pengajuan saya" })).toBeVisible();
      }
    } finally {
      await page.context().close();
      sqlP91("delete from hrd.karyawan where id='P97-HO-'||(select d->>'kode' from fixture)", { kode });
    }
  });
}
