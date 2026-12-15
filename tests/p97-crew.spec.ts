import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { sqlP91 } from "./p91-lokal";

for (const peran of ["owner", "manager"] as const) {
  test(`${peran} tertaut membuka Absen dan Pengajuan dari menu Crew`, async ({ browser }, info) => {
    const kode = randomUUID().slice(0, 8);
    const akun = await sesiUji("qa-p97-crew-" + kode, peran, true);
    sqlP91(`insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
      select 'P97-'||(d->>'kode'), (d->>'uid')::uuid,'03','Karyawan Contoh','Staff',true from fixture`, { kode, uid: akun.user.id });
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
    try {
      await page.goto("/outlet/");
      const tombolMenu = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
      if (await tombolMenu.getAttribute("aria-expanded") === "false") await tombolMenu.click();
      const menu = page.getByRole("navigation", { name: "Menu Crew", exact: true });
      const absensi = menu.getByRole("button", { name: "Absensi", exact: true });
      if (await absensi.getAttribute("aria-expanded") === "false") await absensi.click();
      const respons = page.waitForResponse("**/rpc/hrd_absen_hari");
      await menu.getByRole("link", { name: "Absen", exact: true }).click();
      expect((await (await respons).json()).id).toBe("P97-" + kode);
      await expect(page.getByRole("heading", { name: "Absen", exact: true })).toBeVisible();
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
      if (peran === "owner") {
        await page.keyboard.press("Control+k");
        const cari = page.getByRole("dialog", { name: "Cari menu" });
        await cari.getByPlaceholder("Cari menu…").fill("Jadwal");
        await cari.getByRole("option", { name: "Jadwal", exact: true }).click();
        await expect(page.getByRole("table", { name: "Jadwal Outlet" })).toBeVisible();
      }
      await page.goto("/outlet/freelance/");
      await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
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
    for (const alamat of ["absen", "riwayat-absen", "jadwal", "pengajuan-saya", "data-diri", "payslip-saya"]) {
      await page.goto("/outlet/" + alamat + "/");
      await expect(page.getByText("Akun ini belum tertaut ke data karyawan", { exact: true })).toBeVisible();
    }
  } finally { await page.context().close(); }
});

for (const [rute, peran] of [["absen", "owner"], ["riwayat-absen", "manager"], ["jadwal", "hrd"]] as const) {
  test("Kantor Pusat mendapat satu pesan pada " + rute, async ({ browser }, info) => {
    const kode = randomUUID().slice(0, 8);
    const akun = await sesiUji("qa-p97-ho-" + kode, peran, true);
    sqlP91(`insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
      select 'P97-HO-'||(d->>'kode'),(d->>'uid')::uuid,'HO','Karyawan Contoh','Staff',true from fixture`, { kode, uid: akun.user.id });
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
    try {
      await page.goto("/outlet/" + rute + "/");
      const utama = page.getByRole("main");
      const pesan = utama.getByText("Absensi hanya tersedia untuk karyawan Outlet dan Central Kitchen.", { exact: true });
      await expect(pesan).toBeVisible();
      await expect(pesan).toHaveCount(1);
      await expect(utama.getByText(/AKSES_DITOLAK|Jadwal tidak tersedia|belum bisa (dibuka|dimuat)/)).toHaveCount(0);
      await expect(utama.getByRole("button", { name: "Coba lagi" })).toHaveCount(0);
    } finally {
      await page.context().close();
      sqlP91("delete from hrd.karyawan where id='P97-HO-'||(select d->>'kode' from fixture)", { kode });
    }
  });
}
