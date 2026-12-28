import { expect, test, type Page } from "@playwright/test";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")), colorScheme: "light" });

const foto = "/head-office/periksa-foto/";
const nama = (tanggal: string) => "Crew Uji " + tanggal;
const tanggalUji = ["2024-02-01", "2024-02-29", "2026-02-01", "2026-02-28", "2026-10-01", "2026-10-31",
  "2026-11-01", "2026-11-30", "2026-12-01", "2026-12-29"];

async function siapkan(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-29T00:00:00+07:00"));
  const baris = tanggalUji.map((tanggal): FotoAbsen => ({
    tanggal, nama: nama(tanggal), subjek: tanggal, sumber: "crew", outlet_id: "01", outlet: "Outlet Uji",
    status: "belum", atribut: [], alasan: null, revisi: null, terkunci: false, masuk: null, pulang: null, bukti: [],
  }));
  await page.route("**/functions/v1/periode-gaji", (route) => route.fulfill({ json: {
    bulan: route.request().postDataJSON().bulan, orang: [], tidakTampil: [], bayar: [], tf1Beku: {}, slip: {},
    temuan: { fotoBelum: 2, perluDicek: 0, absenKosong: 0, izinMenunggu: 0, bandingMenunggu: 0 },
  } }));
  await page.route("**/rest/v1/rpc/hrd_p48_foto", (route) => {
    const { p_awal, p_akhir } = route.request().postDataJSON();
    return route.fulfill({ json: baris.filter(({ tanggal }) => p_awal <= tanggal && tanggal <= p_akhir) });
  });
}

for (const [awal, akhir] of [
  ["2026-11-01", "2026-11-30"], ["2026-10-01", "2026-10-31"], ["2026-02-01", "2026-02-28"],
  ["2024-02-01", "2024-02-29"], ["2026-12-01", "2026-12-29"],
]) {
  test("Periode gaji membuka foto " + awal + " sampai " + akhir, async ({ page }, info) => {
    await siapkan(page);
    await page.goto("/head-office/periode-gaji/?bulan=" + awal.slice(0, 7));
    const temuan = page.getByRole("row").filter({ hasText: "Foto belum dicek" });
    await expect(temuan).toContainText("2 foto");
    const tautan = temuan.getByRole("link", { name: "Buka sumber Foto belum dicek" });
    await expect(tautan).toBeVisible();
    const folder = process.env.P182_GAMBAR;
    const gambar = folder && info.project.name.startsWith("chromium") && awal === "2026-11-01";
    const ukuran = page.viewportSize()!.width + ".png";
    if (gambar) {
      await temuan.scrollIntoViewIfNeeded();
      await page.screenshot({ path: folder + "/periode-gaji-" + ukuran, animations: "disabled" });
    }
    const [respons] = await Promise.all([
      page.waitForResponse("**/rest/v1/rpc/hrd_p48_foto"),
      tautan.click(),
    ]);
    const daftar = page.getByRole("table", { name: "Periksa foto" });
    await expect(daftar.getByRole("row").filter({ hasText: "Crew Uji" })).toHaveCount(2);
    if (gambar) await page.screenshot({ path: folder + "/foto-dari-periode-" + ukuran, animations: "disabled" });
    expect(respons.request().postDataJSON()).toEqual({ p_awal: awal, p_akhir: akhir });
    await expect(daftar).toContainText(nama(awal));
    await expect(daftar).toContainText(nama(akhir));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  });
}

test("Periksa foto mempertahankan rentang bawaan dan tautan sejak dari Beranda", async ({ page }) => {
  await siapkan(page);
  for (const [query, awal] of [
    ["", "2026-12-01"], ["?sejak=2026-11-01", "2026-11-29"],
    ["?sejak=2026-11-31&sampai=2026-12-10", "2026-12-01"],
    ["?sejak=2026-12-01&sampai=2026-12-31", "2026-12-01"],
  ]) {
    const [respons] = await Promise.all([page.waitForResponse("**/rest/v1/rpc/hrd_p48_foto"), page.goto(foto + query)]);
    expect(respons.request().postDataJSON()).toEqual({ p_awal: awal, p_akhir: "2026-12-29" });
  }
});
