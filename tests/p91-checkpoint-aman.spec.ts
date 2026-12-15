import { expect, test, type Page } from "@playwright/test";
import { buktiVisualP91 } from "./p91-bukti-visual";
import { fotoP91 } from "./p91-lokal";
import { storagePeran } from "./local-auth.mjs";

const checkpoint = "/head-office/checkpoint/";
const storage = "**/storage/v1/object/hrd-logistik/**";
const tanggal = "2026-12-14";
const sekarang = tanggal + "T01:46:00Z";
const lokasi = ["01", "02", "03"].map((id) => ({ id, nama: "Outlet Uji " + id, lintang: 0, bujur: 0, radius_meter: 100 }));
const pilihan = (page: Page) => page.getByRole("combobox", { name: "Outlet tujuan" });
const isi = (page: Page) => page.getByRole("textbox", { name: "Keterangan (tidak wajib)" });
const foto = (page: Page) => page.getByLabel("Foto tiba", { exact: true });
const alasan = (page: Page) => page.getByRole("dialog", { name: "Lokasi tidak terbaca" });
const kirim = (page: Page) => alasan(page).getByRole("button", { name: "Kirim", exact: true });

async function buka(page: Page, dibaca?: () => void) {
  await page.clock.setFixedTime(new Date(sekarang));
  await page.route("**/rpc/hrd_checkpoint_hari", (r) => { dibaca?.(); return r.fulfill({ json: {
    sekarang, tanggal, boleh_catat: true, rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] }, lokasi, catatan: [],
  } }); });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => sessionStorage.getItem("uji-offline") !== "ya" });
    navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({
      code: 1, message: "GPS uji", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
    });
  });
  await page.goto(checkpoint);
  await expect(pilihan(page)).toContainText("01-Outlet Uji 01");
}

async function siap(page: Page) {
  await foto(page).setInputFiles(fotoP91);
  await isi(page).fill("Keterangan khusus tujuan A");
  await page.getByRole("button", { name: "Catat tiba", exact: true }).click();
  await alasan(page).getByRole("textbox", { name: "Alasan lokasi" }).fill("Izin lokasi ditolak pada uji");
}



test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("bukti A aman di antrean saat unggah gagal dan isian B tetap kosong", async ({ page }, info) => {
  await page.route(storage, (r) => r.fulfill({ status: 500, json: { message: "Unggah uji gagal" } }));
  await buka(page);
  await siap(page);
  await kirim(page).click();
  await expect(page.getByText("Foto belum bisa diunggah. Coba lagi.", { exact: true })).toBeVisible();
  await expect(pilihan(page)).toContainText("02-Outlet Uji 02");
  await expect(isi(page)).toHaveValue("");
  await expect(page.getByText("Foto siap dikirim. Ganti foto", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Catat tiba", exact: true })).toBeDisabled();
  await buktiVisualP91(page, info, "checkpoint-unggah-gagal");
  const a = page.getByRole("list", { name: "Rute hari ini" }).getByRole("button", { name: "01-Outlet Uji 01", exact: true });
  await a.click();
  const detail = page.getByRole("dialog", { name: "01-Outlet Uji 01", exact: true });
  await expect(detail.getByText("Keterangan khusus tujuan A", { exact: true })).toBeVisible();
  await expect(detail.getByText("Izin lokasi ditolak pada uji", { exact: true })).toBeVisible();
  await detail.getByRole("button", { name: "Siapkan foto bukti" }).click();
  await expect(detail.getByRole("link", { name: "Buka foto bukti" })).toHaveAttribute("href", /^blob:/);
});

test("kompresi yang selesai setelah pindah tujuan tidak mengisi foto B", async ({ page }) => {
  await buka(page);
  await page.evaluate(() => {
    const asli = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      const pulihkan = () => asli.call(this, (hasil) => {
        callback(hasil);
        document.documentElement.dataset.kompresi = "selesai";
      }, ...args);
      window.addEventListener("lepas-kompresi", pulihkan, { once: true });
      document.documentElement.dataset.kompresi = "menunggu";
    };
  });
  await foto(page).setInputFiles(fotoP91);
  await expect(page.locator("html")).toHaveAttribute("data-kompresi", "menunggu");
  await pilihan(page).click();
  await page.getByRole("option", { name: "02-Outlet Uji 02", exact: true }).click();
  await page.evaluate(() => window.dispatchEvent(new Event("lepas-kompresi")));
  await expect(page.locator("html")).toHaveAttribute("data-kompresi", "selesai");
  await expect(page.getByText("Ambil foto bukti terlebih dahulu.", { exact: true })).toBeVisible();
  await expect(page.getByText("Foto siap dikirim. Ganti foto", { exact: true })).toHaveCount(0);
});
