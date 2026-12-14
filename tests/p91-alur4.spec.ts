import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const laporan = "/outlet/lapor-kerusakan/";
const checkpoint = "/head-office/checkpoint/";
const rute = "/head-office/atur-rute/";

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (process.env.P91_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p91";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
}

test("Owner memilih outlet, mengunggah bukti, dan melihat laporan di outlet yang dipilih", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p91-lapor-owner-" + randomUUID(), "owner", true);
  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.goto(laporan);
    await expect(page.getByRole("heading", { name: "Lapor kerusakan", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
    await page.getByRole("combobox", { name: "Outlet", exact: true }).click();
    await page.getByRole("option", { name: "Kaliombo", exact: true }).click();
    const aset = "Aset uji Owner " + randomUUID().slice(0, 7);
    await page.getByLabel("Nama aset").fill(aset);
    await page.getByLabel("Deskripsi").fill("Foto dan laporan sintetis P91.");
    await page.getByLabel("Tambah foto").setInputFiles({ name: "p91-uji.png", mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") });
    await gambar(page, info, "lapor-owner");
    const [respons] = await Promise.all([page.waitForResponse("**/rpc/hrd_lapor_kerusakan"),
      page.getByRole("button", { name: "Simpan", exact: true }).click()]);
    expect(respons.ok()).toBe(true);
    const daftar = page.getByRole("table", { name: "Laporan outlet ini", exact: true });
    await expect(daftar.getByRole("row").filter({ hasText: aset })).toContainText("Perlu validasi");
    await page.getByRole("combobox", { name: "Outlet", exact: true }).click();
    await page.getByRole("option", { name: "Pare", exact: true }).click();
    await expect(daftar.getByRole("row").filter({ hasText: aset })).toHaveCount(0);
  } finally {
    await page.context().close();
  }
});

test.describe("Owner · rute dan Checkpoint", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("baris rute menolak outlet ganda, jam harus naik, dan Escape hanya menutup pemilih jam", async ({ page }, info) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.goto(rute);
    const reguler = page.getByRole("table", { name: "Jadwal Reguler", exact: true });
    await expect(reguler.getByText("Selasa", { exact: true })).toBeVisible();
    if (page.viewportSize()!.width >= 1280) {
      const batas = reguler.getByRole("row", { name: /Selasa/ }).getByRole("button", { name: /Loceret.*Pare/ });
      expect(await batas.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await gambar(page, info, "rute-reguler");
    await page.getByRole("button", { name: "Tambah jadwal reguler", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Tambah jadwal reguler", exact: true });
    const pilih = async (label: string, opsi: RegExp) => {
      await dialog.getByRole("combobox", { name: label, exact: true }).click();
      await page.getByRole("option", { name: opsi }).click();
    };
    await pilih("Hari", /Senin/);
    await expect(dialog.getByLabel("Batas berangkat", { exact: true })).toHaveCount(0);
    await pilih("Outlet 1", /^01/);
    await dialog.getByRole("textbox", { name: "Jam tiba 1", exact: true }).fill("09:37");
    await dialog.getByRole("button", { name: "Tambah tujuan", exact: true }).click();
    await pilih("Outlet 2", /^01/);
    await dialog.getByRole("textbox", { name: "Jam tiba 2", exact: true }).fill("09:32");
    const simpan = dialog.getByRole("button", { name: "Simpan", exact: true });
    await simpan.click();
    await expect(dialog.getByRole("alert")).toHaveText("Outlet ini sudah dipilih.");
    await pilih("Outlet 2", /^02/);
    await expect(dialog.getByRole("alert")).toHaveText("Jam tiba harus setelah 09.37.");
    await dialog.getByRole("button", { name: "Naik 2", exact: true }).click();
    await expect(dialog.getByRole("textbox", { name: "Jam tiba 1", exact: true })).toHaveValue("09:32");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await gambar(page, info, "rute-form");
    await dialog.getByRole("button", { name: "Pilih jam tiba 2", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Pemilih jam" })).toBeVisible();
    await gambar(page, info, "pilih-jam");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Pemilih jam" })).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Jam tiba 2", exact: true })).toHaveValue("09:37");
  });

  test("outlet kedua tetap memakai jamnya bila dipilih pertama", async ({ page }, info) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.route("**/rpc/hrd_checkpoint_hari", (route) => route.fulfill({ json: {
      sekarang: "2026-12-15T01:00:00.000Z", tanggal: "2026-12-15", boleh_catat: true,
      rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] },
      lokasi: [
        { id: "01", nama: "Outlet Uji Satu", lintang: 0, bujur: 0, radius_meter: 100 },
        { id: "02", nama: "Outlet Uji Dua", lintang: 0, bujur: 0, radius_meter: 100 },
      ],
      catatan: [],
    } }));
    await page.goto(checkpoint);
    await expect(page.getByRole("heading", { name: "Catat tiba", exact: true })).toBeVisible();
    await expect(page.getByText(/berangkat/i)).toHaveCount(0);
    await page.getByRole("combobox", { name: "Outlet tujuan", exact: true }).click();
    await page.getByRole("option", { name: "02-Outlet Uji Dua", exact: true }).click();
    await expect(page.getByText("Batas tiba 12.30 WIB", { exact: true })).toBeVisible();
    const tujuan = page.getByRole("table", { name: "Rute hari ini", exact: true });
    await expect(tujuan.getByRole("row", { name: /02-Outlet Uji Dua/ })).toContainText("12.30");
    await gambar(page, info, "cp");
    await page.getByRole("tab", { name: "Pantau", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Catat tiba", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Antar ke outlet hari ini", exact: true })).toBeVisible();
  });

  test("hari kosong menampilkan jadwal berikutnya dan meminta alasan GPS sebelum kirim", async ({ page }, info) => {
    await page.addInitScript(() => {
      localStorage.setItem("ssn-theme", "light");
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({
        code: 1, message: "GPS uji", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
      });
    });
    const sekarang = new Date();
    await page.route("**/rpc/hrd_checkpoint_hari", (route) => route.fulfill({ json: {
      sekarang: sekarang.toISOString(), tanggal: "2026-12-14", boleh_catat: true,
      rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" },
      lokasi: [{ id: "01", nama: "Outlet uji", lintang: 0, bujur: 0, radius_meter: 100 }],
      catatan: [], alasan_jadwal: "Kendaraan diperiksa", jadwal_berikutnya: { tanggal: "2026-12-15", jumlah: 2 },
    } }));
    await page.goto(checkpoint);
    await expect(page.getByRole("heading", { name: "Tidak ada jadwal antar hari ini" })).toBeVisible();
    await expect(page.getByText(/Jadwal berikutnya: .*2 outlet/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Atur rute", exact: true })).toBeVisible();
    await gambar(page, info, "checkpoint-tanpa-jadwal");
    await page.getByRole("button", { name: "Catat di luar jadwal" }).click();
    await page.getByLabel("Foto tiba", { exact: true }).setInputFiles({ name: "p91-uji.png", mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") });
    await page.getByLabel("Keterangan (wajib)").fill("Antar sintetis di luar jadwal");
    await page.getByRole("button", { name: "Catat tiba", exact: true }).click();
    const alasan = page.getByRole("dialog", { name: "Lokasi tidak terbaca", exact: true });
    await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeDisabled();
    await alasan.getByLabel("Alasan lokasi").fill("Izin lokasi ditolak");
    await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeEnabled();
    await gambar(page, info, "checkpoint-alasan-lokasi");
  });
});
