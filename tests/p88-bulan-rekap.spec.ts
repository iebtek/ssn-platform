import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import type { RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import { storagePeran } from "./local-auth.mjs";
import { portJalur } from "../scripts/lokal/port.mjs";

const rekap = "/head-office/rekap-absen/";
const sebelumTahunBaru = new Date("2026-12-31T16:59:59Z");
const karyawan = "P88-BULAN";
const rpcRekap = "/rest/v1/rpc/hrd_p48_rekap";

function statistikRekap() {
  const jalur = portJalur();
  if (!jalur.id) return undefined;
  const hasil = execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `select (select count(*) from hrd.karyawan), (select count(*) from hrd.absen_kejadian);`,
    encoding: "utf8",
  }).trim();
  const [jumlahKaryawan, jumlahKejadian] = hasil.split("|").map(Number);
  return { jumlahKaryawan, jumlahKejadian };
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

async function pantauBulan(page: Page) {
  const permintaan: { p_bulan: string; p_karyawan?: string }[] = [];
  await page.clock.setFixedTime(sebelumTahunBaru);
  await page.route("**" + rpcRekap, (route) => {
    const isi: typeof permintaan[number] = route.request().postDataJSON();
    permintaan.push(isi);
    const data: RekapAbsen = {
      sampai: isi.p_bulan, tertutup: false, outlet: [],
      orang: [{ id: karyawan, nama: "Crew Januari", outlet_id: "01", outlet: "Outlet Uji", hari: [] }],
    };
    return route.fulfill({ json: data });
  });
  return permintaan;
}

async function tungguRekap(page: Page) {
  const memuat = page.getByRole("status",{ name:"Memuat dokumen…", exact:true });
  const tabel = page.getByRole("table",{ name:"Rekap per orang" });
  await expect.poll(async () => await memuat.count() === 0 || await tabel.getByRole("row").count() > 1,
    { timeout:30_000 }).toBe(true);
}

test("P88 memilih Januari tahun lampau dan kembali dengan bulan yang sama", async ({ page }, info) => {
  const permintaan = await pantauBulan(page);
  const pilih = page.getByRole("button", { name: "Bulan Rekap absen" });
  const sebelumnya = page.getByRole("button", { name: "Tahun sebelumnya" });
  await page.goto(rekap);
  await expect(pilih).toContainText("Desember 2026");
  await expect.poll(() => permintaan.at(-1)?.p_bulan).toBe("2026-12-01");

  await pilih.click();
  await sebelumnya.click();
  await page.getByRole("button", { name: "Januari 2025", exact: true }).click();
  await expect(page).toHaveURL(/bulan=2025-01$/);
  await expect(pilih).toContainText("Januari 2025");
  await expect.poll(() => permintaan.at(-1)?.p_bulan).toBe("2025-01-01");
  await page.goBack();
  await expect(pilih).toContainText("Desember 2026");
  await expect.poll(() => permintaan.at(-1)?.p_bulan).toBe("2026-12-01");
  await page.goForward();
  await expect(pilih).toContainText("Januari 2025");
  await expect.poll(() => permintaan.at(-1)?.p_bulan).toBe("2025-01-01");

  await page.getByRole("link", { name: "Lihat rincian Crew Januari", exact: true }).click();
  await expect(page).toHaveURL(/bulan=2025-01&karyawan=P88-BULAN$/);
  await expect.poll(() => permintaan.at(-1)).toEqual({ p_bulan: "2025-01-01", p_karyawan: karyawan });
  await page.getByRole("link", { name: "Kembali ke Rekap absen" }).click();
  await expect(page).toHaveURL(/bulan=2025-01$/);
  await expect(pilih).toContainText("Januari 2025");
  await expect.poll(() => permintaan.at(-1)).toEqual({ p_bulan: "2025-01-01" });

  await pilih.click();
  await sebelumnya.click();
  await expect(sebelumnya).toBeDisabled();
  const januari = page.getByRole("button", { name: "Januari 2024", exact: true });
  await expect(januari).toBeEnabled();
  await januari.click();
  await expect(page).toHaveURL(/bulan=2024-01$/);
  await expect(pilih).toContainText("Januari 2024");
  await expect.poll(() => permintaan.at(-1)?.p_bulan).toBe("2024-01-01");
  if (process.env.P88_BUKTI_BULAN && info.project.name.startsWith("chromium")) {
    await pilih.click();
    await expect(sebelumnya).toBeDisabled();
    await page.screenshot({
      path: "docs/modul/hrd/qa-screenshot/p88/rekap-januari-" + page.viewportSize()?.width + "-terang.png",
      animations: "disabled",
    });
  }
});

test("P88 URL pendek dan panjang menjaga Januari serta batas bulan Rekap", async ({ page }) => {
  await page.clock.setFixedTime(sebelumTahunBaru);
  const pilih = page.getByRole("button", { name: "Bulan Rekap absen" });
  for (const [alamat, label, bulan] of [
    ["2024-01", "Januari 2024", "2024-01-01"],
    ["2025-01", "Januari 2025", "2025-01-01"],
    ["2024-01-01", "Januari 2024", "2024-01-01"],
    ["2025-01-01", "Januari 2025", "2025-01-01"],
    ["2023-12", "Desember 2026", "2026-12-01"],
    ["2023-12-01", "Desember 2026", "2026-12-01"],
    ["2025-01-02", "Desember 2026", "2026-12-01"],
    ["2027-01", "Desember 2026", "2026-12-01"],
  ]) {
    await test.step(alamat, async () => {
      const mulai = performance.now();
      const [respons] = await Promise.all([
        page.waitForResponse((nilai) => new URL(nilai.url()).pathname === rpcRekap),
        page.goto(rekap + "?bulan=" + alamat),
      ]);
      const durasiMs = Math.round(performance.now() - mulai);
      await expect(pilih).toContainText(label);
      expect(respons.request().postDataJSON()).toEqual({ p_bulan: bulan });
      if (respons.status() !== 200) {
        console.log(JSON.stringify({
          diagnosis: "P131-P88",
          alamat,
          status: respons.status(),
          durasiMs,
          badan: (await respons.text()).slice(0, 500),
          statistik: statistikRekap(),
        }));
      }
      expect(respons.status()).toBe(200);
      await tungguRekap(page);
    });
  }
});

test("P88 pemilih bulan Rekap mengikuti pergantian tahun WIB dan riwayat URL", async ({ page }) => {
  const permintaan = await pantauBulan(page);
  const pilih = page.getByRole("button", { name: "Bulan Rekap absen" });
  const berikut = page.getByRole("button", { name: "Tahun berikutnya" });
  const sebelumnya = page.getByRole("button", { name: "Tahun sebelumnya" });
  await page.goto(rekap);
  await expect(pilih).toContainText("Desember 2026");
  await pilih.click();
  await expect(berikut).toBeDisabled();
  await sebelumnya.click();
  await sebelumnya.click();
  await expect(sebelumnya).toBeDisabled();
  await expect(page.getByRole("group", { name: "Bulan 2024" }).getByRole("button")).toHaveCount(12);
  await expect(page.getByRole("button", { name: "Januari 2024" })).toBeEnabled();

  await page.clock.setFixedTime(new Date("2026-12-31T17:00:00Z"));
  await page.goto(rekap + "?bulan=2026-12-01");
  await expect(pilih).toContainText("Desember 2026");
  await tungguRekap(page);
  await expect(page.getByRole("cell", { name: "Crew Januari", exact: true })).toBeVisible();
  await pilih.click();
  await berikut.click();
  await expect(page.getByRole("group", { name: "Bulan 2027" }).getByRole("button")).toHaveCount(12);
  await expect(page.getByRole("button", { name: "Februari 2027" })).toBeDisabled();
  await page.getByRole("button", { name: "Januari 2027", exact: true }).click();
  await expect(page).toHaveURL(/bulan=2027-01$/);
  await expect(pilih).toContainText("Januari 2027");
  await expect.poll(() => permintaan.at(-1)?.p_bulan).toBe("2027-01-01");
  await page.goBack();
  await expect(pilih).toContainText("Desember 2026");
  await expect.poll(() => permintaan.at(-1)?.p_bulan).toBe("2026-12-01");
});
